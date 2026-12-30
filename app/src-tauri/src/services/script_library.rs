use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use serde_json::Value;
use sha2::{Digest, Sha256};
use std::fs::{self, File, OpenOptions};
use std::io::Write;
use std::path::{Path, PathBuf};
use std::sync::Mutex;
use unicode_normalization::UnicodeNormalization;
use uuid::Uuid;

/// Saved script envelope kind (55-05 D-13 clean break).
pub const SCRIPT_KIND: &str = "efx-studio-paint-script";
/// Pre-envelope kind — recognized ONLY to refuse it as a clean-break row (D-16).
pub const LEGACY_SCRIPT_KIND: &str = "efx-physics-paint-roto-script";
/// The only paint engine a managed script may name (261027-klx clean break).
/// The retired `efx-physic-paint` literal survives only as refusal input in
/// tests — never as an accepted engine id.
pub const SCRIPT_ENGINE_ID_AQUARELLE: &str = "efx-watercolor";
pub const SCRIPT_VERSION: u64 = 1;
pub const SCRIPT_EXTENSION: &str = ".efx-roto-script.json";
const MAX_FILE_BYTES: u64 = 16 * 1024 * 1024;
const MAX_CANDIDATES: usize = 1_000;
const MAX_NAME_CHARS: usize = 120;
const MAX_METADATA_CHARS: usize = 256;
const MAX_BRUSHES: usize = 2_000;
const MAX_CONTINUATIONS: usize = 600;
const MAX_POINTS_PER_BRUSH: usize = 50_000;
const MAX_TOTAL_POINTS: usize = 250_000;
const MAX_THUMBNAIL_BYTES: usize = 512 * 1024;
const ACTION_TRANSACTION_SCHEMA_VERSION: u64 = 1;
const ACTION_TRANSACTIONS_DIR: &str = ".action-transactions";
const MAX_TRANSACTION_TEXT_CHARS: usize = 256;

#[derive(Clone, Copy, Debug, Deserialize, Serialize, Eq, PartialEq)]
#[serde(rename_all = "kebab-case")]
pub enum ActionTransactionDirection {
    Forward,
    Undo,
    Redo,
}

#[derive(Clone, Copy, Debug, Deserialize, Serialize, Eq, PartialEq)]
#[serde(rename_all = "kebab-case")]
pub enum ActionTransactionMode {
    KeepGroups,
    DeleteActionAndGroups,
}

#[derive(Clone, Debug, Deserialize, Serialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct ActionTransactionAuthority {
    pub project_context_id: String,
    pub layer_id: String,
    pub launch_operation_id: String,
    pub action_id: String,
    pub expected_action_present: bool,
    pub expected_action_revision: String,
    pub expected_physical_revision: String,
    pub expected_physical_hash: String,
}

#[derive(Clone, Debug, Deserialize, Serialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct ActionRetainedArtifactReference {
    pub command_id: String,
    pub generation: u64,
    pub action_id: String,
    pub managed_path: String,
    pub original_revision: String,
    pub integrity_sha256: String,
}

#[derive(Clone, Debug, Deserialize, Serialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct ActionTransactionTarget {
    pub physical_revision: String,
    pub physical_hash: String,
    pub physical_document: Value,
    pub selected_group_id: Option<String>,
    pub cursor_app_frame: u32,
}

#[derive(Clone, Debug, Deserialize, Serialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct ActionTransactionPrepareRequest {
    pub token: String,
    pub command_id: String,
    pub generation: u64,
    pub operation_id: String,
    pub lease_token: String,
    pub direction: ActionTransactionDirection,
    pub mode: ActionTransactionMode,
    pub authority: ActionTransactionAuthority,
    pub impact_digest: String,
    pub retained_artifact: ActionRetainedArtifactReference,
    pub target: ActionTransactionTarget,
}

#[derive(Clone, Debug, Deserialize, Serialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct ActionTransactionAcknowledgeRequest {
    pub token: String,
    pub command_id: String,
    pub generation: u64,
    pub operation_id: String,
    pub lease_token: String,
    pub direction: ActionTransactionDirection,
}

#[derive(Clone, Copy, Debug, Deserialize, Serialize, Eq, PartialEq)]
#[serde(rename_all = "kebab-case")]
pub enum ActionHistoryReleaseReason {
    Eviction,
    RedoBranchTruncation,
    SessionHistoryClear,
}

#[derive(Clone, Debug, Deserialize, Serialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct ActionHistoryReleaseRequest {
    pub project_context_id: String,
    pub launch_operation_id: String,
    pub command_id: String,
    pub generation: u64,
    pub reason: ActionHistoryReleaseReason,
}

#[derive(Clone, Debug, Deserialize, Serialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct ActionTransactionAcknowledgeReceipt {
    schema_version: u64,
    state: String,
    token: String,
    command_id: String,
    generation: u64,
    operation_id: String,
    lease_token: String,
    direction: ActionTransactionDirection,
}

#[derive(Clone, Debug, Deserialize, Serialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct ActiveActionTransaction {
    schema_version: u64,
    state: String,
    #[serde(flatten)]
    request: ActionTransactionPrepareRequest,
}

#[derive(Clone, Debug, Deserialize, Serialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct RetainedActionArtifactMetadata {
    schema_version: u64,
    state: String,
    project_context_id: String,
    launch_operation_id: String,
    command_id: String,
    generation: u64,
    action_id: String,
    managed_path: String,
    original_revision: String,
    integrity_sha256: String,
    byte_length: u64,
}

#[derive(Clone, Debug, Deserialize, Serialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct ActionHistoryReleaseReceipt {
    schema_version: u64,
    state: String,
    project_context_id: String,
    launch_operation_id: String,
    command_id: String,
    generation: u64,
    reason: ActionHistoryReleaseReason,
}

#[derive(Default)]
pub struct ScriptLibraryState {
    active: Mutex<Option<ActiveProjectAuthority>>,
    operation: Mutex<()>,
}

#[derive(Clone)]
struct ActiveProjectAuthority {
    authority: String,
    root: PathBuf,
}

#[derive(Clone, Debug, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ScriptLibraryRow {
    pub id: String,
    pub revision: String,
    pub integrity_sha256: String,
    pub name: String,
    pub created_at: String,
    pub updated_at: String,
    pub source: Value,
    pub thumbnail: Value,
    pub brush_count: usize,
    /// D-16: present when this row is a clean-break / unreadable refused row.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub refusal: Option<String>,
}

#[derive(Clone, Debug, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ScriptLibraryDiagnostic {
    pub code: String,
    pub message: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub filename: Option<String>,
}

#[derive(Clone, Debug, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ScriptLibraryScan {
    pub rows: Vec<ScriptLibraryRow>,
    pub skipped_invalid_count: usize,
    pub diagnostics: Vec<ScriptLibraryDiagnostic>,
}

#[derive(Clone, Debug, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ScriptLibraryOperation {
    pub scan: ScriptLibraryScan,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub script: Option<Value>,
}

#[derive(Clone, Debug, Default, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ScriptLibraryMigration {
    pub copied: usize,
    pub deduplicated: usize,
    pub remapped: usize,
    pub skipped_invalid: usize,
    /// quick-261023-o3n: per-layer Studio script snapshots carried into the
    /// destination package (`scripts/<layerId>/<trackId>-v1.snap`).
    pub snapshots_copied: usize,
    pub diagnostics: Vec<ScriptLibraryDiagnostic>,
}

impl ScriptLibraryState {
    pub fn bind(&self, root: &Path) -> Result<String, String> {
        let _operation = self
            .operation
            .lock()
            .map_err(|_| "Script operation lock poisoned".to_string())?;
        let root = canonical_saved_project_root(root)?;
        ensure_scripts_dir(&root)?;
        let authority = Uuid::new_v4().to_string();
        *self
            .active
            .lock()
            .map_err(|_| "Script authority lock poisoned".to_string())? =
            Some(ActiveProjectAuthority {
                authority: authority.clone(),
                root,
            });
        Ok(authority)
    }

    pub fn clear(&self) -> Result<(), String> {
        let _operation = self
            .operation
            .lock()
            .map_err(|_| "Script operation lock poisoned".to_string())?;
        *self
            .active
            .lock()
            .map_err(|_| "Script authority lock poisoned".to_string())? = None;
        Ok(())
    }

    fn resolve(&self, authority: &str) -> Result<PathBuf, String> {
        let active = self
            .active
            .lock()
            .map_err(|_| "Script authority lock poisoned".to_string())?;
        let active = active
            .as_ref()
            .ok_or_else(|| "No active saved project script authority".to_string())?;
        if active.authority != authority {
            return Err("Stale project script authority".to_string());
        }
        canonical_saved_project_root(&active.root)
    }

    /// quick-261023-o3n: exchange an opaque capability for the canonical saved
    /// project root. The Studio script snapshot commands use this to select the
    /// `.mce` package root without the renderer ever naming a path. A stale or
    /// absent binding is an error — never a guessed path, and the caller maps
    /// it to `refused` without surfacing the message.
    pub fn resolve_authority_root(&self, authority: &str) -> Result<PathBuf, String> {
        self.resolve(authority)
    }

    pub fn validate_active_root(&self, root: &Path) -> Result<(), String> {
        let requested = canonical_saved_project_root(root)?;
        let active = self
            .active
            .lock()
            .map_err(|_| "Script authority lock poisoned".to_string())?;
        let active = active
            .as_ref()
            .ok_or_else(|| "No active saved project script authority".to_string())?;
        let current = canonical_saved_project_root(&active.root)?;
        if requested == current {
            Ok(())
        } else {
            Err("Source project is not the active saved project".to_string())
        }
    }

    fn with_active<T>(
        &self,
        authority: &str,
        operation: impl FnOnce(&Path) -> Result<T, String>,
    ) -> Result<T, String> {
        let _operation = self
            .operation
            .lock()
            .map_err(|_| "Script operation lock poisoned".to_string())?;
        let root = self.resolve(authority)?;
        operation(&root)
    }

    pub fn migrate_active(
        &self,
        source_root: &Path,
        destination_root: &Path,
    ) -> Result<ScriptLibraryMigration, String> {
        let _operation = self
            .operation
            .lock()
            .map_err(|_| "Script operation lock poisoned".to_string())?;
        self.validate_active_root(source_root)?;
        migrate_saved_projects(source_root, destination_root)
    }
}

pub fn scan(state: &ScriptLibraryState, authority: &str) -> Result<ScriptLibraryScan, String> {
    state.with_active(authority, scan_root)
}

pub fn load(
    state: &ScriptLibraryState,
    authority: &str,
    script_id: &str,
) -> Result<ScriptLibraryOperation, String> {
    state.with_active(authority, |root| {
        let value = read_valid_managed(root, script_id)?;
        Ok(ScriptLibraryOperation {
            scan: scan_root(root)?,
            script: Some(value),
        })
    })
}

pub fn save(
    state: &ScriptLibraryState,
    authority: &str,
    script: Value,
) -> Result<ScriptLibraryOperation, String> {
    state.with_active(authority, |root| {
        let validated = validate_document(script, None)?;
        let id = document_id(&validated)?;
        let path = managed_path(root, &id)?;
        if path.exists() {
            return Err("A script with this ID already exists".to_string());
        }
        atomic_write_json(&path, &validated, false)?;
        Ok(ScriptLibraryOperation {
            scan: scan_root(root)?,
            script: Some(validated),
        })
    })
}

pub fn rename(
    state: &ScriptLibraryState,
    authority: &str,
    script_id: &str,
    expected_revision: &str,
    name: &str,
) -> Result<ScriptLibraryOperation, String> {
    state.with_active(authority, |root| {
        let normalized = normalize_name(name)?;
        let scan = scan_root(root)?;
        if scan.rows.iter().any(|row| {
            row.id != script_id
                && row.name.nfc().collect::<String>() == normalized.nfc().collect::<String>()
        }) {
            return Err("A script with this name already exists".to_string());
        }
        let mut value = read_valid_managed(root, script_id)?;
        require_revision(&value, expected_revision)?;
        let object = value
            .as_object_mut()
            .ok_or_else(|| "Invalid script document".to_string())?;
        object.insert("name".into(), Value::String(normalized));
        object.insert("updatedAt".into(), Value::String(Utc::now().to_rfc3339()));
        let validated = validate_document(value, Some(script_id))?;
        atomic_write_json(&managed_path(root, script_id)?, &validated, true)?;
        Ok(ScriptLibraryOperation {
            scan: scan_root(root)?,
            script: Some(validated),
        })
    })
}

pub fn delete(
    state: &ScriptLibraryState,
    authority: &str,
    script_id: &str,
    expected_revision: &str,
) -> Result<ScriptLibraryOperation, String> {
    state.with_active(authority, |root| {
        let value = read_valid_managed(root, script_id)?;
        require_revision(&value, expected_revision)?;
        let path = managed_path(root, script_id)?;
        fs::remove_file(&path)
            .map_err(|error| format!("Could not delete managed script: {error}"))?;
        sync_directory(path.parent().unwrap_or(root));
        Ok(ScriptLibraryOperation {
            scan: scan_root(root)?,
            script: None,
        })
    })
}

pub fn prepare_transaction(
    state: &ScriptLibraryState,
    authority: &str,
    request: ActionTransactionPrepareRequest,
) -> Result<Value, String> {
    state.with_active(authority, |root| prepare_transaction_root(root, request))
}

pub fn discover_action_transaction(
    state: &ScriptLibraryState,
    authority: &str,
) -> Result<Option<Value>, String> {
    state.with_active(authority, |root| {
        let transactions = ensure_action_transactions_dir(root)?;
        let mut candidates = fs::read_dir(&transactions)
            .map_err(|error| format!("Could not scan Action transactions directory: {error}"))?
            .filter_map(Result::ok)
            .filter_map(|entry| {
                let name = entry.file_name().to_string_lossy().to_string();
                let token = name.strip_prefix("committed-")
                    .and_then(|value| value.strip_suffix(".json"))
                    .or_else(|| name.strip_prefix("active-").and_then(|value| value.strip_suffix(".json")))?;
                Some((name.starts_with("committed-"), token.to_string(), entry.path()))
            })
            .collect::<Vec<_>>();
        candidates.sort_by(|left, right| left.1.cmp(&right.1).then(right.0.cmp(&left.0)));
        candidates.dedup_by(|left, right| left.1 == right.1);
        candidates.retain(|(_, token, _)| !acknowledged_transaction_path(&transactions, token).map(|path| path.exists()).unwrap_or(false));
        if candidates.len() > 1 {
            return Err("Multiple unresolved Action transactions require manual recovery".to_string());
        }
        let Some((_, token, path)) = candidates.pop() else { return Ok(None); };
        Ok(Some(read_transaction_record(&path, &token, "recoverable Action transaction")?))
    })
}

pub fn transaction_status(
    state: &ScriptLibraryState,
    authority: &str,
    token: &str,
) -> Result<Value, String> {
    state.with_active(authority, |root| transaction_status_root(root, token))
}

pub fn commit_transaction(
    state: &ScriptLibraryState,
    authority: &str,
    token: &str,
) -> Result<Value, String> {
    state.with_active(authority, |root| commit_transaction_root(root, token))
}

pub fn recover_transaction(
    state: &ScriptLibraryState,
    authority: &str,
    token: &str,
) -> Result<Value, String> {
    state.with_active(authority, |root| recover_transaction_root(root, token))
}

pub fn acknowledge_transaction(
    state: &ScriptLibraryState,
    authority: &str,
    request: ActionTransactionAcknowledgeRequest,
) -> Result<Value, String> {
    state.with_active(authority, |root| {
        acknowledge_transaction_root(root, request)
    })
}

pub fn release_action_history(
    state: &ScriptLibraryState,
    authority: &str,
    request: ActionHistoryReleaseRequest,
) -> Result<Value, String> {
    state.with_active(authority, |root| release_action_history_root(root, request))
}

pub(crate) fn prepare_transaction_value(
    state: &ScriptLibraryState,
    authority: &str,
    request: Value,
) -> Result<Value, String> {
    let request = serde_json::from_value::<ActionTransactionPrepareRequest>(request)
        .map_err(|error| format!("Invalid Action transaction prepare request: {error}"))?;
    prepare_transaction(state, authority, request)
}

pub(crate) fn transaction_status_value(
    state: &ScriptLibraryState,
    authority: &str,
    token: &str,
) -> Result<Value, String> {
    transaction_status(state, authority, token)
}

pub(crate) fn commit_transaction_value(
    state: &ScriptLibraryState,
    authority: &str,
    token: &str,
) -> Result<Value, String> {
    commit_transaction(state, authority, token)
}

pub(crate) fn recover_transaction_value(
    state: &ScriptLibraryState,
    authority: &str,
    token: &str,
) -> Result<Value, String> {
    recover_transaction(state, authority, token)
}

pub(crate) fn acknowledge_transaction_value(
    state: &ScriptLibraryState,
    authority: &str,
    request: Value,
) -> Result<Value, String> {
    let request = serde_json::from_value::<ActionTransactionAcknowledgeRequest>(request)
        .map_err(|error| format!("Invalid Action transaction acknowledge request: {error}"))?;
    acknowledge_transaction(state, authority, request)
}

pub(crate) fn release_action_history_value(
    state: &ScriptLibraryState,
    authority: &str,
    request: Value,
) -> Result<Value, String> {
    let request = serde_json::from_value::<ActionHistoryReleaseRequest>(request)
        .map_err(|error| format!("Invalid Action history release request: {error}"))?;
    release_action_history(state, authority, request)
}

fn prepare_transaction_root(
    root: &Path,
    request: ActionTransactionPrepareRequest,
) -> Result<Value, String> {
    validate_prepare_request(root, &request)?;
    let transactions = ensure_action_transactions_dir(root)?;
    reject_replayed_transaction_token(&transactions, &request.token)?;
    if active_transaction_paths(&transactions)?.next().is_some() {
        return Err("Action transaction recovery is already required".to_string());
    }
    prepare_or_validate_retained_artifact(root, &transactions, &request)?;

    let record = ActiveActionTransaction {
        schema_version: ACTION_TRANSACTION_SCHEMA_VERSION,
        state: "prepared".to_string(),
        request,
    };
    let value = serde_json::to_value(&record).map_err(|error| {
        format!("Could not serialize Action transaction prepare record: {error}")
    })?;
    atomic_write_json(
        &active_transaction_path(&transactions, &record.request.token)?,
        &value,
        false,
    )?;
    Ok(value)
}

fn transaction_status_root(root: &Path, token: &str) -> Result<Value, String> {
    validate_transaction_token(token)?;
    let transactions = ensure_action_transactions_dir(root)?;
    let committed = committed_transaction_path(&transactions, token)?;
    if committed.is_file() {
        return read_transaction_record(&committed, token, "committed Action transaction");
    }
    let active = active_transaction_path(&transactions, token)?;
    if active.is_file() {
        return read_transaction_record(&active, token, "active Action transaction");
    }
    let receipt = acknowledged_transaction_path(&transactions, token)?;
    if receipt.is_file() {
        return read_json_bounded(&receipt);
    }
    Err("Unknown Action transaction token".to_string())
}

fn commit_transaction_root(root: &Path, token: &str) -> Result<Value, String> {
    validate_transaction_token(token)?;
    let transactions = ensure_action_transactions_dir(root)?;
    let active_path = active_transaction_path(&transactions, token)?;
    let committed_path = committed_transaction_path(&transactions, token)?;
    if committed_path.exists() {
        return Err("Action transaction direction is already committed".to_string());
    }
    let active_value = read_transaction_record(&active_path, token, "active Action transaction")?;
    let mut record = serde_json::from_value::<ActiveActionTransaction>(active_value)
        .map_err(|error| format!("Invalid active Action transaction record: {error}"))?;
    if record.state != "prepared" {
        return Err("Action transaction is not prepared".to_string());
    }
    let retained = read_retained_artifact(&transactions, &record.request)?;
    let action_path = managed_path(root, &record.request.authority.action_id)?;
    let tombstone = tombstone_path(&transactions, token)?;
    if tombstone.exists() {
        return Err("Action transaction tombstone already exists".to_string());
    }

    match record.request.direction {
        ActionTransactionDirection::Undo => {
            if action_path.exists() {
                return Err("Action presence changed before Undo commit".to_string());
            }
            atomic_write_bytes(&action_path, &retained, false)?;
            let restored = read_valid_managed(root, &record.request.authority.action_id)?;
            require_revision(
                &restored,
                &record.request.authority.expected_action_revision,
            )?;
        }
        ActionTransactionDirection::Forward | ActionTransactionDirection::Redo => {
            let action = read_valid_managed(root, &record.request.authority.action_id)?;
            require_revision(&action, &record.request.authority.expected_action_revision)?;
            let current_bytes = read_managed_bytes(root, &record.request.authority.action_id)?;
            if current_bytes != retained {
                return Err("Action bytes changed from retained history authority".to_string());
            }
            fs::rename(&action_path, &tombstone).map_err(|error| {
                format!("Could not move Action to transaction tombstone: {error}")
            })?;
            sync_directory(&transactions);
            if let Some(scripts) = action_path.parent() {
                sync_directory(scripts);
            }
        }
    }

    record.state = "committed".to_string();
    let committed_value = serde_json::to_value(&record)
        .map_err(|error| format!("Could not serialize committed Action transaction: {error}"))?;
    atomic_write_json(&committed_path, &committed_value, false)?;
    Ok(committed_value)
}

fn recover_transaction_root(root: &Path, token: &str) -> Result<Value, String> {
    validate_transaction_token(token)?;
    let transactions = ensure_action_transactions_dir(root)?;
    let committed_path = committed_transaction_path(&transactions, token)?;
    if committed_path.is_file() {
        let mut value =
            read_transaction_record(&committed_path, token, "committed Action transaction")?;
        value
            .as_object_mut()
            .ok_or_else(|| "Invalid committed Action transaction record".to_string())?
            .insert(
                "state".to_string(),
                Value::String("recovery-required".to_string()),
            );
        return Ok(value);
    }

    let active_path = active_transaction_path(&transactions, token)?;
    let record_value = read_transaction_record(&active_path, token, "active Action transaction")?;
    let record = serde_json::from_value::<ActiveActionTransaction>(record_value)
        .map_err(|error| format!("Invalid active Action transaction record: {error}"))?;
    restore_prepared_transaction(root, &transactions, &active_path, &record)?;
    Ok(serde_json::json!({
        "state": "recovered-prepared",
        "token": token,
        "actionPresent": record.request.authority.expected_action_present
    }))
}

fn acknowledge_transaction_root(
    root: &Path,
    request: ActionTransactionAcknowledgeRequest,
) -> Result<Value, String> {
    validate_acknowledge_request(&request)?;
    let transactions = ensure_action_transactions_dir(root)?;
    let receipt_path = acknowledged_transaction_path(&transactions, &request.token)?;
    if receipt_path.is_file() {
        let mut receipt = serde_json::from_value::<ActionTransactionAcknowledgeReceipt>(
            read_json_bounded(&receipt_path)?,
        )
        .map_err(|error| format!("Invalid Action transaction acknowledge receipt: {error}"))?;
        require_acknowledge_identity(&receipt, &request)?;
        if receipt.state == "acknowledged" {
            return acknowledge_result(&receipt, false);
        }
        if receipt.state != "cleanup-pending" {
            return Err("Invalid Action transaction acknowledge state".to_string());
        }
        cleanup_committed_transaction(&transactions, &request.token)?;
        receipt.state = "acknowledged".to_string();
        let value = serde_json::to_value(&receipt)
            .map_err(|error| format!("Could not serialize Action acknowledge receipt: {error}"))?;
        atomic_write_json(&receipt_path, &value, true)?;
        return acknowledge_result(&receipt, true);
    }

    let committed_path = committed_transaction_path(&transactions, &request.token)?;
    let committed_value = read_transaction_record(
        &committed_path,
        &request.token,
        "committed Action transaction",
    )?;
    let committed = serde_json::from_value::<ActiveActionTransaction>(committed_value)
        .map_err(|error| format!("Invalid committed Action transaction record: {error}"))?;
    if committed.state != "committed"
        || committed.request.command_id != request.command_id
        || committed.request.generation != request.generation
        || committed.request.operation_id != request.operation_id
        || committed.request.lease_token != request.lease_token
        || committed.request.direction != request.direction
    {
        return Err("Stale Action transaction acknowledge identity".to_string());
    }

    let mut receipt = ActionTransactionAcknowledgeReceipt {
        schema_version: ACTION_TRANSACTION_SCHEMA_VERSION,
        state: "cleanup-pending".to_string(),
        token: request.token.clone(),
        command_id: request.command_id,
        generation: request.generation,
        operation_id: request.operation_id,
        lease_token: request.lease_token,
        direction: request.direction,
    };
    let pending = serde_json::to_value(&receipt)
        .map_err(|error| format!("Could not serialize cleanup-pending receipt: {error}"))?;
    atomic_write_json(&receipt_path, &pending, false)?;
    cleanup_committed_transaction(&transactions, &request.token)?;
    receipt.state = "acknowledged".to_string();
    let acknowledged = serde_json::to_value(&receipt)
        .map_err(|error| format!("Could not serialize acknowledged receipt: {error}"))?;
    atomic_write_json(&receipt_path, &acknowledged, true)?;
    acknowledge_result(&receipt, true)
}

fn release_action_history_root(
    root: &Path,
    request: ActionHistoryReleaseRequest,
) -> Result<Value, String> {
    validate_history_release_request(&request)?;
    let transactions = ensure_action_transactions_dir(root)?;
    reject_active_retained_reference(&transactions, &request.command_id, request.generation)?;
    let receipt_path =
        released_history_path(&transactions, &request.command_id, request.generation)?;

    if receipt_path.is_file() {
        let mut receipt = serde_json::from_value::<ActionHistoryReleaseReceipt>(read_json_bounded(
            &receipt_path,
        )?)
        .map_err(|error| format!("Invalid Action history release receipt: {error}"))?;
        require_history_release_identity(&receipt, &request)?;
        if receipt.state == "released" {
            cleanup_retained_artifact(&transactions, &request.command_id, request.generation)?;
            return history_release_result(&receipt, false);
        }
        if receipt.state != "cleanup-pending" {
            return Err("Invalid Action history release state".to_string());
        }
        cleanup_retained_artifact(&transactions, &request.command_id, request.generation)?;
        receipt.state = "released".to_string();
        let value = serde_json::to_value(&receipt).map_err(|error| {
            format!("Could not serialize Action history release receipt: {error}")
        })?;
        atomic_write_json(&receipt_path, &value, true)?;
        return history_release_result(&receipt, true);
    }

    let metadata = read_retained_metadata(&transactions, &request.command_id, request.generation)?;
    if metadata.project_context_id != request.project_context_id
        || metadata.launch_operation_id != request.launch_operation_id
    {
        return Err("Action history release owner does not match retained authority".to_string());
    }
    verify_retained_metadata_bytes(&transactions, &metadata)?;

    let mut receipt = ActionHistoryReleaseReceipt {
        schema_version: ACTION_TRANSACTION_SCHEMA_VERSION,
        state: "cleanup-pending".to_string(),
        project_context_id: request.project_context_id,
        launch_operation_id: request.launch_operation_id,
        command_id: request.command_id,
        generation: request.generation,
        reason: request.reason,
    };
    let pending = serde_json::to_value(&receipt)
        .map_err(|error| format!("Could not serialize Action history release receipt: {error}"))?;
    atomic_write_json(&receipt_path, &pending, false)?;
    cleanup_retained_artifact(&transactions, &receipt.command_id, receipt.generation)?;
    receipt.state = "released".to_string();
    let released = serde_json::to_value(&receipt)
        .map_err(|error| format!("Could not serialize Action history release receipt: {error}"))?;
    atomic_write_json(&receipt_path, &released, true)?;
    history_release_result(&receipt, true)
}

fn validate_history_release_request(request: &ActionHistoryReleaseRequest) -> Result<(), String> {
    validate_transaction_text(&request.project_context_id, "project context ID")?;
    validate_transaction_text(&request.launch_operation_id, "launch operation ID")?;
    validate_transaction_text(&request.command_id, "history command ID")?;
    if request.generation == 0 {
        return Err("Action history generation must be positive".to_string());
    }
    Ok(())
}

fn require_history_release_identity(
    receipt: &ActionHistoryReleaseReceipt,
    request: &ActionHistoryReleaseRequest,
) -> Result<(), String> {
    if receipt.schema_version != ACTION_TRANSACTION_SCHEMA_VERSION
        || receipt.project_context_id != request.project_context_id
        || receipt.launch_operation_id != request.launch_operation_id
        || receipt.command_id != request.command_id
        || receipt.generation != request.generation
        || receipt.reason != request.reason
    {
        Err("Stale Action history release identity".to_string())
    } else {
        Ok(())
    }
}

fn reject_active_retained_reference(
    transactions: &Path,
    command_id: &str,
    generation: u64,
) -> Result<(), String> {
    for path in active_transaction_paths(transactions)? {
        reject_symlink(&path, "active Action transaction")?;
        let value = read_json_bounded(&path)?;
        let active = serde_json::from_value::<ActiveActionTransaction>(value)
            .map_err(|error| format!("Invalid active Action transaction record: {error}"))?;
        if active.request.command_id == command_id && active.request.generation == generation {
            return Err(
                "Retained Action history artifact is referenced by active recovery".to_string(),
            );
        }
    }
    Ok(())
}

fn cleanup_retained_artifact(
    transactions: &Path,
    command_id: &str,
    generation: u64,
) -> Result<(), String> {
    for (path, label) in [
        (
            retained_bytes_path(transactions, command_id, generation)?,
            "retained Action bytes",
        ),
        (
            retained_metadata_path(transactions, command_id, generation)?,
            "retained Action metadata",
        ),
    ] {
        reject_symlink(&path, label)?;
        if path.exists() {
            fs::remove_file(&path).map_err(|error| format!("Could not remove {label}: {error}"))?;
            sync_directory(transactions);
        }
    }
    Ok(())
}

fn history_release_result(
    receipt: &ActionHistoryReleaseReceipt,
    released: bool,
) -> Result<Value, String> {
    Ok(serde_json::json!({
        "state": "released",
        "projectContextId": receipt.project_context_id,
        "launchOperationId": receipt.launch_operation_id,
        "commandId": receipt.command_id,
        "generation": receipt.generation,
        "reason": receipt.reason,
        "released": released
    }))
}

fn validate_acknowledge_request(
    request: &ActionTransactionAcknowledgeRequest,
) -> Result<(), String> {
    validate_transaction_token(&request.token)?;
    validate_transaction_text(&request.command_id, "history command ID")?;
    validate_transaction_text(&request.operation_id, "operation ID")?;
    validate_transaction_text(&request.lease_token, "lease token")?;
    if request.generation == 0 {
        return Err("Action transaction generation must be positive".to_string());
    }
    Ok(())
}

fn require_acknowledge_identity(
    receipt: &ActionTransactionAcknowledgeReceipt,
    request: &ActionTransactionAcknowledgeRequest,
) -> Result<(), String> {
    if receipt.schema_version != ACTION_TRANSACTION_SCHEMA_VERSION
        || receipt.token != request.token
        || receipt.command_id != request.command_id
        || receipt.generation != request.generation
        || receipt.operation_id != request.operation_id
        || receipt.lease_token != request.lease_token
        || receipt.direction != request.direction
    {
        Err("Stale Action transaction acknowledge identity".to_string())
    } else {
        Ok(())
    }
}

fn cleanup_committed_transaction(transactions: &Path, token: &str) -> Result<(), String> {
    for (path, label) in [
        (
            tombstone_path(transactions, token)?,
            "Action transaction tombstone",
        ),
        (
            active_transaction_path(transactions, token)?,
            "active Action transaction",
        ),
        (
            committed_transaction_path(transactions, token)?,
            "committed Action transaction",
        ),
    ] {
        reject_symlink(&path, label)?;
        if path.exists() {
            fs::remove_file(&path).map_err(|error| format!("Could not remove {label}: {error}"))?;
            sync_directory(transactions);
        }
    }
    Ok(())
}

fn acknowledge_result(
    receipt: &ActionTransactionAcknowledgeReceipt,
    cleaned: bool,
) -> Result<Value, String> {
    serde_json::to_value(serde_json::json!({
        "state": "acknowledged",
        "token": receipt.token,
        "commandId": receipt.command_id,
        "generation": receipt.generation,
        "operationId": receipt.operation_id,
        "leaseToken": receipt.lease_token,
        "direction": receipt.direction,
        "cleaned": cleaned
    }))
    .map_err(|error| format!("Could not serialize acknowledge result: {error}"))
}

fn read_transaction_record(path: &Path, token: &str, label: &str) -> Result<Value, String> {
    reject_symlink(path, label)?;
    if !path.is_file() {
        return Err("Unknown Action transaction token".to_string());
    }
    let value = read_json_bounded(path)?;
    let record = serde_json::from_value::<ActiveActionTransaction>(value.clone())
        .map_err(|error| format!("Invalid {label} record: {error}"))?;
    if record.schema_version != ACTION_TRANSACTION_SCHEMA_VERSION || record.request.token != token {
        return Err("Invalid active Action transaction identity".to_string());
    }
    Ok(value)
}

fn restore_prepared_transaction(
    root: &Path,
    transactions: &Path,
    active_path: &Path,
    record: &ActiveActionTransaction,
) -> Result<(), String> {
    if record.state != "prepared" {
        return Err("Prepared recovery found an invalid transaction state".to_string());
    }
    let action_path = managed_path(root, &record.request.authority.action_id)?;
    let tombstone = tombstone_path(transactions, &record.request.token)?;
    let action_exists = action_path.exists();
    let tombstone_exists = tombstone.exists();
    match record.request.direction {
        ActionTransactionDirection::Undo => match (action_exists, tombstone_exists) {
            (false, false) => {}
            (true, false) => {
                let retained = read_retained_artifact(transactions, &record.request)?;
                let restored = read_managed_bytes(root, &record.request.authority.action_id)?;
                if restored != retained {
                    return Err(
                        "Prepared Undo recovery found ambiguous Action authority".to_string()
                    );
                }
                fs::remove_file(&action_path).map_err(|error| {
                    format!("Could not roll back prepared Undo Action restoration: {error}")
                })?;
                if let Some(scripts) = action_path.parent() {
                    sync_directory(scripts);
                }
            }
            _ => return Err("Prepared Undo transaction has ambiguous file authority".to_string()),
        },
        ActionTransactionDirection::Forward | ActionTransactionDirection::Redo => {
            match (action_exists, tombstone_exists) {
                (true, false) => {}
                (false, true) => {
                    reject_symlink(&tombstone, "Action transaction tombstone")?;
                    fs::rename(&tombstone, &action_path).map_err(|error| {
                        format!("Could not restore prepared Action transaction: {error}")
                    })?;
                    sync_directory(transactions);
                    if let Some(scripts) = action_path.parent() {
                        sync_directory(scripts);
                    }
                }
                _ => {
                    return Err(
                        "Prepared Action transaction has ambiguous file authority".to_string()
                    )
                }
            }
        }
    }
    fs::remove_file(active_path)
        .map_err(|error| format!("Could not clear prepared Action transaction: {error}"))?;
    sync_directory(transactions);
    Ok(())
}

fn recover_prepared_transactions_before_scan(root: &Path) -> Result<(), String> {
    let transactions = ensure_action_transactions_dir(root)?;
    let paths = active_transaction_paths(&transactions)?.collect::<Vec<_>>();
    for active_path in paths {
        reject_symlink(&active_path, "active Action transaction")?;
        let value = read_json_bounded(&active_path)?;
        let record = serde_json::from_value::<ActiveActionTransaction>(value)
            .map_err(|error| format!("Invalid active Action transaction record: {error}"))?;
        validate_transaction_token(&record.request.token)?;
        if committed_transaction_path(&transactions, &record.request.token)?.is_file() {
            return Err("Action transaction recovery required before ordinary scan".to_string());
        }
        restore_prepared_transaction(root, &transactions, &active_path, &record)?;
    }
    Ok(())
}

fn reconcile_retained_history_before_scan(root: &Path) -> Result<(), String> {
    let transactions = ensure_action_transactions_dir(root)?;
    let mut entries = fs::read_dir(&transactions)
        .map_err(|error| format!("Could not scan retained Action history: {error}"))?
        .filter_map(Result::ok)
        .collect::<Vec<_>>();
    entries.sort_by_key(|entry| entry.file_name());

    for entry in entries
        .iter()
        .filter(|entry| entry.file_name().to_string_lossy().starts_with("released-"))
    {
        let path = entry.path();
        reject_symlink(&path, "Action history release receipt")?;
        if !entry
            .file_type()
            .map_err(|error| format!("Could not inspect Action history release receipt: {error}"))?
            .is_file()
        {
            return Err("Action history release receipt is not a regular file".to_string());
        }
        let mut receipt =
            serde_json::from_value::<ActionHistoryReleaseReceipt>(read_json_bounded(&path)?)
                .map_err(|error| format!("Invalid Action history release receipt: {error}"))?;
        validate_history_release_request(&ActionHistoryReleaseRequest {
            project_context_id: receipt.project_context_id.clone(),
            launch_operation_id: receipt.launch_operation_id.clone(),
            command_id: receipt.command_id.clone(),
            generation: receipt.generation,
            reason: receipt.reason,
        })?;
        if receipt.schema_version != ACTION_TRANSACTION_SCHEMA_VERSION
            || released_history_path(&transactions, &receipt.command_id, receipt.generation)?
                != path
            || (receipt.state != "cleanup-pending" && receipt.state != "released")
        {
            return Err("Invalid Action history release receipt identity".to_string());
        }
        reject_active_retained_reference(&transactions, &receipt.command_id, receipt.generation)?;
        cleanup_retained_artifact(&transactions, &receipt.command_id, receipt.generation)?;
        if receipt.state == "cleanup-pending" {
            receipt.state = "released".to_string();
            let value = serde_json::to_value(&receipt).map_err(|error| {
                format!("Could not serialize Action history release receipt: {error}")
            })?;
            atomic_write_json(&path, &value, true)?;
        }
    }

    let mut retained_entries = fs::read_dir(&transactions)
        .map_err(|error| format!("Could not scan retained Action history: {error}"))?
        .filter_map(Result::ok)
        .filter(|entry| entry.file_name().to_string_lossy().starts_with("retained-"))
        .collect::<Vec<_>>();
    retained_entries.sort_by_key(|entry| entry.file_name());
    for entry in retained_entries {
        let path = entry.path();
        reject_symlink(&path, "retained Action history artifact")?;
        if !entry
            .file_type()
            .map_err(|error| format!("Could not inspect retained Action history: {error}"))?
            .is_file()
        {
            return Err("Retained Action history artifact is not a regular file".to_string());
        }
        match path.extension().and_then(|extension| extension.to_str()) {
            Some("json") => {
                let metadata = serde_json::from_value::<RetainedActionArtifactMetadata>(
                    read_json_bounded(&path)?,
                )
                .map_err(|error| format!("Invalid retained Action metadata: {error}"))?;
                if retained_metadata_path(&transactions, &metadata.command_id, metadata.generation)?
                    != path
                {
                    return Err("Invalid retained Action history metadata path".to_string());
                }
                let metadata = read_retained_metadata(
                    &transactions,
                    &metadata.command_id,
                    metadata.generation,
                )?;
                verify_retained_metadata_bytes(&transactions, &metadata)?;
            }
            Some("action") => {
                if !path.with_extension("json").is_file() {
                    return Err("Retained Action history artifact is incomplete".to_string());
                }
            }
            _ => return Err("Ambiguous retained Action history artifact".to_string()),
        }
    }
    Ok(())
}

fn validate_prepare_request(
    root: &Path,
    request: &ActionTransactionPrepareRequest,
) -> Result<(), String> {
    validate_transaction_token(&request.token)?;
    validate_transaction_text(&request.command_id, "history command ID")?;
    validate_transaction_text(&request.operation_id, "operation ID")?;
    validate_transaction_text(&request.lease_token, "lease token")?;
    validate_transaction_text(&request.authority.project_context_id, "project context ID")?;
    validate_transaction_text(&request.authority.layer_id, "layer ID")?;
    validate_transaction_text(
        &request.authority.launch_operation_id,
        "launch operation ID",
    )?;
    validate_transaction_text(
        &request.authority.expected_action_revision,
        "expected Action revision",
    )?;
    validate_transaction_text(
        &request.authority.expected_physical_revision,
        "expected physical revision",
    )?;
    validate_transaction_text(
        &request.authority.expected_physical_hash,
        "expected physical hash",
    )?;
    validate_sha256(&request.impact_digest, "impact digest")?;
    if request.generation == 0 {
        return Err("Action transaction generation must be positive".to_string());
    }

    let action_filename = managed_filename(&request.authority.action_id)?;
    let expected_present = !matches!(request.direction, ActionTransactionDirection::Undo);
    if request.authority.expected_action_present != expected_present {
        return Err("Action presence does not match transaction direction".to_string());
    }
    let action_path = managed_path(root, &request.authority.action_id)?;
    if request.authority.expected_action_present {
        let action = read_valid_managed(root, &request.authority.action_id)?;
        require_revision(&action, &request.authority.expected_action_revision)?;
    } else if action_path.exists() {
        return Err("Action presence changed before transaction prepare".to_string());
    }

    let retained = &request.retained_artifact;
    if retained.command_id != request.command_id
        || retained.generation != request.generation
        || retained.action_id != request.authority.action_id
        || retained.managed_path != format!("scripts/{action_filename}")
        || retained.original_revision != request.authority.expected_action_revision
    {
        return Err(
            "Retained Action artifact reference does not match transaction authority".to_string(),
        );
    }
    validate_sha256(&retained.integrity_sha256, "retained Action integrity")?;

    validate_transaction_text(
        &request.target.physical_revision,
        "target physical revision",
    )?;
    validate_transaction_text(&request.target.physical_hash, "target physical hash")?;
    if !request.target.physical_document.is_object() {
        return Err("Target physical document must be an object".to_string());
    }
    let target_bytes = serde_json::to_vec(&request.target.physical_document)
        .map_err(|error| format!("Could not serialize target physical document: {error}"))?;
    if target_bytes.len() as u64 > MAX_FILE_BYTES {
        return Err("Target physical document exceeds the size limit".to_string());
    }
    if let Some(selected_group_id) = &request.target.selected_group_id {
        validate_transaction_text(selected_group_id, "selected Group ID")?;
    }
    // WR-01: the physical hash is the recovery settlement anchor — recompute
    // the canonical project equality from the opaque physical document and
    // reject a caller-supplied hash that does not match before any retained
    // artifact or recovery anchor is persisted.
    let recomputed_hash = canonical_physical_hash(&request.target.physical_document)?;
    if recomputed_hash != request.target.physical_hash {
        return Err("Target physical hash does not match the canonical physical document".to_string());
    }
    Ok(())
}

// ---------------------------------------------------------------------------
// WR-01 canonical physical hash. The encoding mirrors
// `buildPhysicPaintRotoProjectEquality` in physicsPaintRotoPhysicalModel.ts
// byte-for-byte; the parity contract tests pin the two implementations
// together.
//
// NUMBERS ARE THEIR IEEE-754 BIT PATTERN, never a decimal rendering. Rust's
// `f64` Display and ECMAScript's `String(number)` disagree in three reachable
// ways: exponent notation (`1e21` / `1e-7`), negative zero (`-0` vs `0`), and
// shortest-roundtrip tie breaking (this side rounds half away from zero,
// ECMAScript half to even, so `-890236549097760.25` renders `.3` here and `.2`
// there). Motion values are unbounded (any finite rotation, any finite
// positive scale), so all three are reachable from the shipped inspector, and
// any one of them forks the document revision across languages. `to_bits()`
// and the TypeScript `DataView` encode are exact and agree by construction —
// do not reintroduce decimal formatting.
// ---------------------------------------------------------------------------

fn canonical_string(value: &str) -> String {
    format!("s{}:{};", value.len(), value)
}

/// G-52-6: mirror of `encodeCanonicalDataUrlPayload` in
/// physicsPaintRotoPhysicalModel.ts — the payload is fingerprinted by a
/// head+tail+length token, never the full dataUrl (reveal-baked keys carry
/// multi-MB PNGs; concatenating them cost ~10s per reveal rail at open).
/// Validated payloads are ASCII base64, so char/byte slicing agree.
/// 52.1 (D-05): the canonical JSON form carries the payload bytes as a bare
/// base64 string (a raw Uint8Array cannot survive JSON.stringify). The caller
/// decodes base64 → raw bytes before hashing. The token mirrors the JS
/// `buildFrameBytesToken`: `d<len>:<head-64-hex>:<tail-64-hex>;` — O(1),
/// change-safe for same-encoder WebP output.
fn canonical_bytes_payload(bytes: &[u8]) -> String {
    let head_len = bytes.len().min(64);
    let tail_start = bytes.len().saturating_sub(64);
    let head: String = bytes[..head_len].iter().map(|byte| format!("{byte:02x}")).collect();
    let tail: String = bytes[tail_start..].iter().map(|byte| format!("{byte:02x}")).collect();
    format!("d{}:{}:{};", bytes.len(), head, tail)
}

fn canonical_number(value: f64) -> String {
    format!("n{:016x};", value.to_bits())
}

fn canonical_optional_number(value: Option<f64>) -> String {
    match value {
        Some(number) => canonical_number(number),
        None => "u;".to_string(),
    }
}

fn canonical_boolean(value: bool) -> String {
    if value {
        "1;".to_string()
    } else {
        "0;".to_string()
    }
}

fn canonical_background(value: Option<&Value>) -> Result<String, String> {
    match value {
        Some(Value::Null) | None => Ok("null;".to_string()),
        Some(Value::Object(object)) => {
            let background = object
                .get("background")
                .and_then(Value::as_str)
                .ok_or("Target physical document background is malformed")?;
            let grain_strength = object
                .get("grainStrength")
                .and_then(Value::as_f64)
                .ok_or("Target physical document grainStrength is malformed")?;
            let color = object.get("color").and_then(Value::as_str);
            // 260923-bcm: the scale is part of the persisted equality fingerprint,
            // mirroring `encodeCanonicalBackground` in physicsPaintRotoPhysicalModel.ts.
            let grain_scale = object
                .get("grainScale")
                .and_then(Value::as_f64)
                .unwrap_or(1.0);
            // quick 261222-tgt: the paper emboss joins the same fingerprint
            // (`paperEmboss ?? 0.3`), keeping the two encodings in lockstep.
            let paper_emboss = object
                .get("paperEmboss")
                .and_then(Value::as_f64)
                .unwrap_or(0.3);
            let mut encoded = String::new();
            encoded.push_str(&canonical_string(background));
            encoded.push_str(&canonical_number(grain_strength));
            match color {
                Some(color) => encoded.push_str(&canonical_string(color)),
                None => encoded.push_str("u;"),
            }
            encoded.push_str(&canonical_number(grain_scale));
            encoded.push_str(&canonical_number(paper_emboss));
            Ok(encoded)
        }
        Some(_) => Err("Target physical document background must be an object or null".to_string()),
    }
}

fn canonical_records(records: &[Value]) -> Result<String, String> {
    let mut ordered: Vec<&Value> = records.iter().collect();
    ordered.sort_by(|left, right| {
        let left_id = left.get("keyId").and_then(Value::as_str).unwrap_or("");
        let right_id = right.get("keyId").and_then(Value::as_str).unwrap_or("");
        left_id.cmp(right_id)
    });
    let mut encoded = String::new();
    for record in &ordered {
        let key_id = record
            .get("keyId")
            .and_then(Value::as_str)
            .ok_or("Target physical document record keyId is malformed")?;
        let app_frame = record
            .get("appFrame")
            .and_then(Value::as_f64)
            .ok_or("Target physical document record appFrame is malformed")?;
        let payload = record
            .get("payload")
            .and_then(Value::as_object)
            .ok_or("Target physical document record payload is malformed")?;
        let frame_index = payload
            .get("frameIndex")
            .and_then(Value::as_f64)
            .ok_or("Target physical document payload frameIndex is malformed")?;
        let payload_app_frame = payload
            .get("appFrame")
            .and_then(Value::as_f64)
            .ok_or("Target physical document payload appFrame is malformed")?;
        // quick 261230-gft: mirror the TS `encodeCanonicalRecordPayloadTerm`
        // (physicsPaintRotoPhysicalModel.ts): a payload carrying `media` (a
        // package frame reference — relativePath + digest, no `bytes` member)
        // canonicalizes to the `m<enc(relativePath)><enc(digest)>;` carrier
        // term, byte-identical to the TS encoder, and media wins when both
        // carriers appear. Without this branch a reference-only record hit the
        // same "payload bytes is malformed" error as the JSON transport bug;
        // the base64-bytes branch stays byte-for-byte as it was.
        let payload_term = match payload.get("media") {
            Some(media) => {
                let relative_path = media
                    .get("relativePath")
                    .and_then(Value::as_str)
                    .ok_or("Target physical document payload media is malformed")?;
                let digest = media
                    .get("digest")
                    .and_then(Value::as_str)
                    .ok_or("Target physical document payload media is malformed")?;
                format!(
                    "m{}{};",
                    canonical_string(relative_path),
                    canonical_string(digest)
                )
            }
            None => {
                let bytes_encoded = payload
                    .get("bytes")
                    .and_then(Value::as_str)
                    .ok_or("Target physical document payload bytes is malformed")?;
                let bytes = decode_base64(bytes_encoded).map_err(|_| {
                    "Target physical document payload bytes is malformed".to_string()
                })?;
                canonical_bytes_payload(&bytes)
            }
        };
        let width = payload.get("width").and_then(Value::as_f64);
        let height = payload.get("height").and_then(Value::as_f64);
        encoded.push_str(&canonical_string(key_id));
        encoded.push_str(&canonical_number(app_frame));
        encoded.push_str(&canonical_number(frame_index));
        encoded.push_str(&canonical_number(payload_app_frame));
        encoded.push_str(&payload_term);
        encoded.push_str(&canonical_optional_number(width));
        encoded.push_str(&canonical_optional_number(height));
    }
    Ok(format!("{}:{encoded}", ordered.len()))
}

fn canonical_loop_clips(loop_clips: &[Value]) -> Result<String, String> {
    let mut ordered: Vec<&Value> = loop_clips.iter().collect();
    ordered.sort_by(|left, right| {
        let left_id = left.get("loopId").and_then(Value::as_str).unwrap_or("");
        let right_id = right.get("loopId").and_then(Value::as_str).unwrap_or("");
        left_id.cmp(right_id)
    });
    let mut encoded = String::new();
    for clip in &ordered {
        let loop_id = clip
            .get("loopId")
            .and_then(Value::as_str)
            .ok_or("Target physical document loop loopId is malformed")?;
        let placement_start = clip
            .get("placementStart")
            .and_then(Value::as_f64)
            .ok_or("Target physical document loop placementStart is malformed")?;
        let source_key_ids = clip
            .get("sourceKeyIds")
            .and_then(Value::as_array)
            .ok_or("Target physical document loop sourceKeyIds is malformed")?;
        let mode = clip
            .get("mode")
            .and_then(Value::as_str)
            .ok_or("Target physical document loop mode is malformed")?;
        encoded.push_str(&canonical_string(loop_id));
        encoded.push_str(&canonical_number(placement_start));
        encoded.push_str(&format!("ids:{}:", source_key_ids.len()));
        for source_key_id in source_key_ids {
            encoded.push_str(&canonical_string(
                source_key_id
                    .as_str()
                    .ok_or("Target physical document loop source key id is malformed")?,
            ));
        }
        match clip.get("repeat") {
            Some(Value::String(repeat)) if repeat == "infinity" => {
                encoded.push_str(&canonical_string("infinity"));
            }
            Some(repeat) => {
                encoded.push_str(&canonical_number(
                    repeat
                        .as_f64()
                        .ok_or("Target physical document loop repeat is malformed")?,
                ));
            }
            None => return Err("Target physical document loop repeat is missing".to_string()),
        }
        encoded.push_str(&canonical_string(mode));
        // 59-01 (REL-02): the rail-kind discriminator joins the fingerprint at
        // the identical TypeScript ordinal — immediately after `mode` and
        // before the scriptId block — and only when present. Phase 52-01 added
        // the term to the TS encoder and never mirrored it here, so every
        // reveal/playscript clip produced a different project equality and the
        // physical-edit guard rejected the request.
        if let Some(rail_kind) = clip.get("railKind").and_then(Value::as_str) {
            encoded.push_str(&canonical_string(rail_kind));
        }
        if let Some(script_id) = clip.get("scriptId").and_then(Value::as_str) {
            let motion = clip
                .get("motion")
                .and_then(Value::as_object)
                .ok_or("Target physical document loop motion is malformed")?;
            let deformation = motion
                .get("deformation")
                .and_then(Value::as_f64)
                .ok_or("Target physical document loop motion deformation is malformed")?;
            let position = motion
                .get("position")
                .and_then(Value::as_f64)
                .ok_or("Target physical document loop motion position is malformed")?;
            // 261030-ey9: rotation/scale are conditional terms at the same
            // ordinal as the TypeScript encoder — present AND nonzero only.
            let rotation = motion.get("rotation").and_then(Value::as_f64);
            let scale = motion.get("scale").and_then(Value::as_f64);
            let override_color = clip
                .get("overrideColor")
                .and_then(Value::as_str)
                .unwrap_or("");
            encoded.push_str(&canonical_string(script_id));
            encoded.push_str(&canonical_number(deformation));
            encoded.push_str(&canonical_number(position));
            if let Some(rotation) = rotation.filter(|value| *value != 0.0) {
                encoded.push_str(&canonical_number(rotation));
            }
            if let Some(scale) = scale.filter(|value| *value != 0.0) {
                encoded.push_str(&canonical_number(scale));
            }
            encoded.push_str(&canonical_string(override_color));
        }
        if let Some(sync_state) = clip.get("syncState").and_then(Value::as_str) {
            let provenance_state = clip
                .get("provenanceState")
                .and_then(Value::as_str)
                .ok_or("Target physical document loop provenanceState is malformed")?;
            let phase_origin = clip
                .get("phaseOrigin")
                .and_then(Value::as_f64)
                .ok_or("Target physical document loop phaseOrigin is malformed")?;
            let original_end_exclusive = clip
                .get("originalEndExclusive")
                .and_then(Value::as_f64)
                .ok_or("Target physical document loop originalEndExclusive is malformed")?;
            let visible_ranges = clip
                .get("visibleRanges")
                .and_then(Value::as_array)
                .ok_or("Target physical document loop visibleRanges is malformed")?;
            let frame_overrides = clip
                .get("frameOverrides")
                .and_then(Value::as_array)
                .ok_or("Target physical document loop frameOverrides is malformed")?;
            encoded.push_str(&canonical_string(sync_state));
            encoded.push_str(&canonical_string(provenance_state));
            encoded.push_str(&canonical_number(phase_origin));
            encoded.push_str(&canonical_number(original_end_exclusive));
            encoded.push_str(&format!("ranges:{}:", visible_ranges.len()));
            for range in visible_ranges {
                let start = range
                    .get("start")
                    .and_then(Value::as_f64)
                    .ok_or("Target physical document loop range start is malformed")?;
                let end_exclusive = range
                    .get("endExclusive")
                    .and_then(Value::as_f64)
                    .ok_or("Target physical document loop range endExclusive is malformed")?;
                encoded.push_str(&canonical_number(start));
                encoded.push_str(&canonical_number(end_exclusive));
            }
            encoded.push_str(&format!("overrides:{}:", frame_overrides.len()));
            for frame_override in frame_overrides {
                let app_frame = frame_override
                    .get("appFrame")
                    .and_then(Value::as_f64)
                    .ok_or("Target physical document loop override appFrame is malformed")?;
                let key_id = frame_override
                    .get("keyId")
                    .and_then(Value::as_str)
                    .ok_or("Target physical document loop override keyId is malformed")?;
                encoded.push_str(&canonical_number(app_frame));
                encoded.push_str(&canonical_string(key_id));
            }
        }
    }
    Ok(format!("{}:{encoded}", ordered.len()))
}

// ---------------------------------------------------------------------------
// 59-04 (MOTN-12 / REL-02): rail-motion canonical term.
//
// Mirrors `encodeCanonicalRailMotions` in physicsPaintRotoPhysicalModel.ts at
// the ordinal reserved by 59-01: after `loops:` and before `incoming-breaks:`.
// The collection is untrusted input on this boundary (a caller-supplied
// physical document), so the encoder validates the whole record before it
// builds any bytes and fails closed: a malformed collection is an error naming
// the field, never a silently skipped term. The caps mirror the TypeScript
// parser (T-59-11): 512 records, 5 channels per record, 4096 keys per channel,
// 128-character ids.
// ---------------------------------------------------------------------------

const RAIL_MOTION_MAX_RECORDS: usize = 512;
const RAIL_MOTION_MAX_CHANNELS: usize = 5;
const RAIL_MOTION_MAX_KEYS: usize = 4096;
const RAIL_MOTION_ID_MAX_LENGTH: usize = 128;
const RAIL_MOTION_FRAME_LIMIT: f64 = 1_000_000.0;
const RAIL_MOTION_WIGGLE_LIMIT: f64 = 1_000_000.0;
const RAIL_MOTION_POSITION_LIMIT_PX: f64 = 1_000_000.0;

/// The fixed channel order (D-13). Grouped Position occupies the first two
/// slots; the writer canonicalizes input order into this sequence, so two
/// channel arrays that differ only in order encode byte-identically.
const RAIL_MOTION_CHANNEL_ORDER: [&str; RAIL_MOTION_MAX_CHANNELS] =
    ["position-x", "position-y", "scale", "rotation", "opacity"];

struct CanonicalRailMotionKey {
    frame: f64,
    value: f64,
    easing: String,
    wiggle: f64,
}

// 261108-gh0: the channel carries a whole-timeline wiggle amplitude and the
// mode flag that selects between it and the per-key fallback. Both members are
// read TOLERANTLY (absent -> 0 / true) so a stored pre-261108-gh0 document
// still opens; the encoder below always emits both.
struct CanonicalRailMotionChannel<'a> {
    id: &'a str,
    wiggle: f64,
    wiggle_global: bool,
    keys: Vec<CanonicalRailMotionKey>,
}

fn rail_motion_channel_is_known(channel_id: &str) -> bool {
    RAIL_MOTION_CHANNEL_ORDER.contains(&channel_id)
}

/// Value domains (D-09), mirroring `railMotionValueIsValid` exactly.
fn rail_motion_value_is_valid(channel_id: &str, value: f64) -> bool {
    if !value.is_finite() {
        return false;
    }
    match channel_id {
        "position-x" | "position-y" => value.abs() <= RAIL_MOTION_POSITION_LIMIT_PX,
        "scale" => value > 0.0,
        "rotation" => true,
        "opacity" => (0.0..=1.0).contains(&value),
        _ => false,
    }
}

fn rail_motion_bounded_id(value: Option<&str>) -> Option<&str> {
    match value {
        Some(id)
            if !id.trim().is_empty() && id.chars().count() <= RAIL_MOTION_ID_MAX_LENGTH =>
        {
            Some(id)
        }
        _ => None,
    }
}

// 261108-gh0 provenance: Rust has NO unknown-member allowlist for rail-motion
// channels, unlike the TS `RAIL_MOTION_CHANNEL_KEYS` check. That asymmetry
// predates this quick and is intentionally NOT changed here: the locked spec's
// "keep exact-member validation" lives on the TS side. Rust still validates
// every KNOWN member it consumes and always emits both channel wiggle members.
fn canonical_rail_motions(rail_motions: &[Value]) -> Result<String, String> {
    if rail_motions.len() > RAIL_MOTION_MAX_RECORDS {
        return Err(format!(
            "Target physical document railMotions carries {} records; at most {} are supported",
            rail_motions.len(),
            RAIL_MOTION_MAX_RECORDS
        ));
    }
    let mut ordered: Vec<&Value> = rail_motions.iter().collect();
    ordered.sort_by(|left, right| {
        let left_id = left.get("railId").and_then(Value::as_str).unwrap_or("");
        let right_id = right.get("railId").and_then(Value::as_str).unwrap_or("");
        left_id.cmp(right_id)
    });

    let mut encoded = String::new();
    let mut seen_rail_ids: Vec<&str> = Vec::new();
    for record in &ordered {
        let object = record
            .as_object()
            .ok_or("Target physical document railMotions record is malformed")?;
        let rail_id = rail_motion_bounded_id(object.get("railId").and_then(Value::as_str))
            .ok_or("Target physical document railMotions railId is malformed")?;
        if seen_rail_ids.contains(&rail_id) {
            return Err(format!(
                "Target physical document railMotions duplicate railId {rail_id}"
            ));
        }
        seen_rail_ids.push(rail_id);
        let anchor_key_id =
            rail_motion_bounded_id(object.get("anchorKeyId").and_then(Value::as_str))
                .ok_or("Target physical document railMotions anchorKeyId is malformed")?;
        let channels = object
            .get("channels")
            .and_then(Value::as_array)
            .ok_or("Target physical document railMotions channels is malformed")?;
        if channels.is_empty() {
            return Err(format!(
                "Target physical document railMotions record {rail_id} channels is empty"
            ));
        }
        if channels.len() > RAIL_MOTION_MAX_CHANNELS {
            return Err(format!(
                "Target physical document railMotions record {rail_id} channels carries {} channels; at most {} are supported",
                channels.len(),
                RAIL_MOTION_MAX_CHANNELS
            ));
        }

        let mut parsed_channels: Vec<CanonicalRailMotionChannel<'_>> = Vec::new();
        for channel in channels {
            let channel_object = channel
                .as_object()
                .ok_or("Target physical document railMotions channel is malformed")?;
            let channel_id = channel_object
                .get("id")
                .and_then(Value::as_str)
                .ok_or("Target physical document railMotions channel id is malformed")?;
            if !rail_motion_channel_is_known(channel_id) {
                return Err(format!(
                    "Target physical document railMotions record {rail_id} has unknown channel id {channel_id}"
                ));
            }
            if parsed_channels
                .iter()
                .any(|seen| seen.id == channel_id)
            {
                return Err(format!(
                    "Target physical document railMotions record {rail_id} duplicate channel id {channel_id}"
                ));
            }
            // 261108-gh0 tolerant read, mirroring the TS parser exactly:
            // ABSENT -> default; PRESENT -> strict type and domain. `null` is
            // present and therefore malformed, never a silent default.
            let wiggle = match channel_object.get("wiggle") {
                None => 0.0,
                Some(value) => {
                    let wiggle = value.as_f64().ok_or_else(|| {
                        format!(
                            "Target physical document railMotions channel {channel_id} in record {rail_id} wiggle is malformed"
                        )
                    })?;
                    if !wiggle.is_finite() || !(0.0..=RAIL_MOTION_WIGGLE_LIMIT).contains(&wiggle) {
                        return Err(format!(
                            "Target physical document railMotions channel {channel_id} in record {rail_id} wiggle is outside 0..{RAIL_MOTION_WIGGLE_LIMIT}"
                        ));
                    }
                    wiggle
                }
            };
            let wiggle_global = match channel_object.get("wiggleGlobal") {
                None => true,
                Some(value) => value.as_bool().ok_or_else(|| {
                    format!(
                        "Target physical document railMotions channel {channel_id} in record {rail_id} wiggleGlobal is malformed"
                    )
                })?,
            };
            let keys = channel_object
                .get("keys")
                .and_then(Value::as_array)
                .ok_or("Target physical document railMotions channel keys is malformed")?;
            if keys.is_empty() {
                return Err(format!(
                    "Target physical document railMotions channel {channel_id} in record {rail_id} is empty"
                ));
            }
            if keys.len() > RAIL_MOTION_MAX_KEYS {
                return Err(format!(
                    "Target physical document railMotions channel {channel_id} in record {rail_id} carries {} keys; at most {} are supported",
                    keys.len(),
                    RAIL_MOTION_MAX_KEYS
                ));
            }
            let mut parsed_keys = Vec::with_capacity(keys.len());
            let mut previous_frame: Option<f64> = None;
            for key in keys {
                let key_object = key
                    .as_object()
                    .ok_or("Target physical document railMotions key is malformed")?;
                let frame = key_object
                    .get("frame")
                    .and_then(Value::as_f64)
                    .ok_or("Target physical document railMotions key frame is malformed")?;
                if !frame.is_finite()
                    || frame.fract() != 0.0
                    || !(0.0..=RAIL_MOTION_FRAME_LIMIT).contains(&frame)
                {
                    return Err(format!(
                        "Target physical document railMotions channel {channel_id} in record {rail_id} has an invalid frame"
                    ));
                }
                if let Some(previous) = previous_frame {
                    if frame <= previous {
                        return Err(format!(
                            "Target physical document railMotions channel {channel_id} in record {rail_id} has non-ascending frames"
                        ));
                    }
                }
                previous_frame = Some(frame);
                let value = key_object
                    .get("value")
                    .and_then(Value::as_f64)
                    .ok_or("Target physical document railMotions key value is malformed")?;
                if !rail_motion_value_is_valid(channel_id, value) {
                    return Err(format!(
                        "Target physical document railMotions channel {channel_id} in record {rail_id} has a value outside the channel domain"
                    ));
                }
                let easing = key_object
                    .get("easing")
                    .and_then(Value::as_str)
                    .ok_or("Target physical document railMotions key easing is malformed")?;
                if easing != "linear" && easing != "hold" && easing != "ease" && easing != "stop-motion" {
                    return Err(format!(
                        "Target physical document railMotions channel {channel_id} in record {rail_id} has an invalid easing"
                    ));
                }
                let wiggle = key_object
                    .get("wiggle")
                    .and_then(Value::as_f64)
                    .ok_or("Target physical document railMotions key wiggle is malformed")?;
                if !wiggle.is_finite() || wiggle < 0.0 || wiggle > RAIL_MOTION_WIGGLE_LIMIT {
                    return Err(format!(
                        "Target physical document railMotions channel {channel_id} in record {rail_id} has an invalid wiggle"
                    ));
                }
                parsed_keys.push(CanonicalRailMotionKey {
                    frame,
                    value,
                    easing: easing.to_string(),
                    wiggle,
                });
            }
            parsed_channels.push(CanonicalRailMotionChannel {
                id: channel_id,
                wiggle,
                wiggle_global,
                keys: parsed_keys,
            });
        }

        // D-12 grouped Position: both axes present or both absent, and the
        // pair carries an identical frame set. Checked before any bytes are
        // written for the record, so a malformed pair fails deterministically.
        let position_x = parsed_channels
            .iter()
            .find(|channel| channel.id == "position-x");
        let position_y = parsed_channels
            .iter()
            .find(|channel| channel.id == "position-y");
        match (position_x, position_y) {
            (Some(x_channel), Some(y_channel)) => {
                let x_keys = &x_channel.keys;
                let y_keys = &y_channel.keys;
                let frames_match = x_keys.len() == y_keys.len()
                    && x_keys
                        .iter()
                        .zip(y_keys.iter())
                        .all(|(x_key, y_key)| x_key.frame == y_key.frame);
                if !frames_match {
                    return Err(format!(
                        "Target physical document railMotions record {rail_id} position-x and position-y must carry an identical frame set"
                    ));
                }
            }
            (None, None) => {}
            _ => {
                return Err(format!(
                    "Target physical document railMotions record {rail_id} position-x and position-y must both be present or both be absent"
                ));
            }
        }

        encoded.push_str(&canonical_string(rail_id));
        encoded.push_str(&canonical_string(anchor_key_id));
        encoded.push_str(&format!("{}:", parsed_channels.len()));
        for channel_id in RAIL_MOTION_CHANNEL_ORDER {
            if let Some(channel) = parsed_channels
                .iter()
                .find(|candidate| candidate.id == channel_id)
            {
                encoded.push_str(&canonical_string(channel.id));
                // 261108-gh0: channel wiggle amplitude then the mode boolean,
                // immediately after the id and before the key count.
                encoded.push_str(&canonical_number(channel.wiggle));
                encoded.push_str(&canonical_boolean(channel.wiggle_global));
                encoded.push_str(&format!("{}:", channel.keys.len()));
                for key in &channel.keys {
                    encoded.push_str(&canonical_number(key.frame));
                    encoded.push_str(&canonical_number(key.value));
                    encoded.push_str(&canonical_string(&key.easing));
                    encoded.push_str(&canonical_number(key.wiggle));
                }
            }
        }
    }
    Ok(format!("{}:{encoded}", ordered.len()))
}

fn canonical_incoming_breaks(breaks: &[Value]) -> Result<String, String> {
    let mut ordered: Vec<&Value> = breaks.iter().collect();
    ordered.sort_by(|left, right| {
        left.as_str()
            .unwrap_or("")
            .cmp(right.as_str().unwrap_or(""))
    });
    let mut encoded = String::new();
    for break_id in &ordered {
        encoded.push_str(&canonical_string(
            break_id
                .as_str()
                .ok_or("Target physical document incoming break id is malformed")?,
        ));
    }
    Ok(format!("{}:{encoded}", ordered.len()))
}

fn hash_canonical_physical_value(source: &str) -> String {
    let mut hash: u32 = 2_166_136_261;
    for byte in source.bytes() {
        hash ^= u32::from(byte);
        hash = hash.wrapping_mul(16_777_619);
    }
    format!("{}-{:x}", source.len(), hash)
}

/// Canonical project-equality term order (59-01 / REL-02). ADDITIVE ONLY —
/// every term is appended in this exact sequence in both languages:
///
///   records
///   group-overrides     (non-empty only)
///   interpolation
///   mode
///   loops               (non-empty only)
///   rail-motions        (non-empty only — Phase 59 motion collection)
///   incoming-breaks     (non-empty only)
///   capacity
///   motion
///   background
///   selection
///   cursor
///
/// The TypeScript authority is `buildPhysicPaintRotoProjectEqualitySource` in
/// physicsPaintRotoPhysicalModel.ts; the shared golden fixture
/// `app/src/lib/__fixtures__/railMotionCanonical.golden.json` pins both
/// encodings term-for-term. Reordering an existing term moves every project
/// value — add new terms at their reserved ordinal instead.
pub(crate) fn canonical_physical_source(document: &Value) -> Result<String, String> {
    let object = document
        .as_object()
        .ok_or("Target physical document must be an object")?;
    let records = object
        .get("realKeyRecords")
        .and_then(Value::as_array)
        .ok_or("Target physical document is missing realKeyRecords")?;
    let group_overrides = object.get("groupOverrideRecords").and_then(Value::as_array);
    let interpolation = object
        .get("interpolation")
        .and_then(Value::as_object)
        .ok_or("Target physical document is missing interpolation")?;
    let loop_clips = match object.get("loopClips").and_then(Value::as_array) {
        Some(loop_clips) => loop_clips.as_slice(),
        None => &[],
    };
    // 59-04: a present railMotions member is untrusted input and must fail
    // closed when it is not an array — only absence means the empty collection
    // (the TypeScript parser draws the same line).
    let rail_motions: &[Value] = match object.get("railMotions") {
        None => &[],
        Some(value) => value
            .as_array()
            .map(Vec::as_slice)
            .ok_or("Target physical document railMotions is malformed")?,
    };
    let incoming_breaks = match object
        .get("incomingInterpolationBreakKeyIds")
        .and_then(Value::as_array)
    {
        Some(incoming_breaks) => incoming_breaks.as_slice(),
        None => &[],
    };
    let capacity = object
        .get("capacity")
        .and_then(Value::as_f64)
        .ok_or("Target physical document is missing capacity")?;
    let script_motion = object
        .get("scriptMotion")
        .and_then(Value::as_object)
        .ok_or("Target physical document is missing scriptMotion")?;
    let background = object.get("background");
    let selected_key_id = object.get("selectedKeyId");
    let cursor_app_frame = object
        .get("cursorAppFrame")
        .and_then(Value::as_f64)
        .ok_or("Target physical document is missing cursorAppFrame")?;

    let mut source = String::new();
    source.push_str(&format!("records:{}", canonical_records(records)?));
    if let Some(group_overrides) = group_overrides {
        if !group_overrides.is_empty() {
            source.push_str(&format!(
                "group-overrides:{}",
                canonical_records(group_overrides)?
            ));
        }
    }
    let interpolation_enabled = interpolation
        .get("enabled")
        .and_then(Value::as_bool)
        .ok_or("Target physical document interpolation enabled is malformed")?;
    let interpolation_mode = interpolation
        .get("mode")
        .and_then(Value::as_str)
        .ok_or("Target physical document interpolation mode is malformed")?;
    source.push_str(&format!(
        "interpolation:{}",
        canonical_boolean(interpolation_enabled)
    ));
    source.push_str(&format!("mode:{}", canonical_string(interpolation_mode)));
    if !loop_clips.is_empty() {
        source.push_str(&format!("loops:{}", canonical_loop_clips(loop_clips)?));
    }
    // 59-04: `rail-motions:` occupies the ordinal reserved by 59-01 — after
    // `loops:` and before `incoming-breaks:`. Same D-29 idiom as Loop Clips:
    // an absent or empty collection contributes NO term, so every
    // pre-Phase-59 project value keeps its exact revision.
    if !rail_motions.is_empty() {
        source.push_str(&format!(
            "rail-motions:{}",
            canonical_rail_motions(rail_motions)?
        ));
    }
    if !incoming_breaks.is_empty() {
        source.push_str(&format!(
            "incoming-breaks:{}",
            canonical_incoming_breaks(incoming_breaks)?
        ));
    }
    source.push_str(&format!("capacity:{}", canonical_number(capacity)));
    let deformation = script_motion
        .get("deformation")
        .and_then(Value::as_f64)
        .ok_or("Target physical document scriptMotion deformation is malformed")?;
    let position = script_motion
        .get("position")
        .and_then(Value::as_f64)
        .ok_or("Target physical document scriptMotion position is malformed")?;
    // 261030-ey9: same conditional ordinal as the Loop Clip block and the
    // TypeScript project-equality template.
    let rotation = script_motion.get("rotation").and_then(Value::as_f64);
    let scale = script_motion.get("scale").and_then(Value::as_f64);
    source.push_str(&format!(
        "motion:{}{}",
        canonical_number(deformation),
        canonical_number(position)
    ));
    if let Some(rotation) = rotation.filter(|value| *value != 0.0) {
        source.push_str(&canonical_number(rotation));
    }
    if let Some(scale) = scale.filter(|value| *value != 0.0) {
        source.push_str(&canonical_number(scale));
    }
    source.push_str(&format!("background:{}", canonical_background(background)?));
    source.push_str(&format!(
        "selection:{}",
        match selected_key_id {
            Some(Value::Null) | None => "null;".to_string(),
            Some(selected) => canonical_string(
                selected
                    .as_str()
                    .ok_or("Target physical document selectedKeyId is malformed")?,
            ),
        }
    ));
    source.push_str(&format!("cursor:{}", canonical_number(cursor_app_frame)));

    Ok(source)
}

/// Recompute the canonical project equality fingerprint for one physical
/// document, mirroring `buildPhysicPaintRotoProjectEquality` in
/// physicsPaintRotoPhysicalModel.ts. Returns the `project-<len>-<hex>` string
/// or a closed error when the document is not a canonical physical document.
pub fn canonical_physical_hash(document: &Value) -> Result<String, String> {
    let source = canonical_physical_source(document)?;
    Ok(format!("project-{}", hash_canonical_physical_value(&source)))
}

fn prepare_or_validate_retained_artifact(
    root: &Path,
    transactions: &Path,
    request: &ActionTransactionPrepareRequest,
) -> Result<(), String> {
    if released_history_path(transactions, &request.command_id, request.generation)?.exists() {
        return Err("Released Action history identity cannot be reused".to_string());
    }
    let metadata_path =
        retained_metadata_path(transactions, &request.command_id, request.generation)?;
    let bytes_path = retained_bytes_path(transactions, &request.command_id, request.generation)?;
    let metadata_exists = metadata_path.exists();
    let bytes_exist = bytes_path.exists();
    if metadata_exists != bytes_exist {
        return Err("Retained Action history artifact is incomplete".to_string());
    }
    if metadata_exists {
        read_retained_artifact(transactions, request)?;
        return Ok(());
    }
    if !matches!(request.direction, ActionTransactionDirection::Forward) {
        return Err("Retained Action history artifact was not found".to_string());
    }

    let bytes = read_managed_bytes(root, &request.authority.action_id)?;
    let integrity_sha256 = format!("{:x}", Sha256::digest(&bytes));
    if integrity_sha256 != request.retained_artifact.integrity_sha256 {
        return Err("Retained Action integrity does not match exact managed bytes".to_string());
    }
    let metadata = RetainedActionArtifactMetadata {
        schema_version: ACTION_TRANSACTION_SCHEMA_VERSION,
        state: "retained".to_string(),
        project_context_id: request.authority.project_context_id.clone(),
        launch_operation_id: request.authority.launch_operation_id.clone(),
        command_id: request.command_id.clone(),
        generation: request.generation,
        action_id: request.authority.action_id.clone(),
        managed_path: request.retained_artifact.managed_path.clone(),
        original_revision: request.retained_artifact.original_revision.clone(),
        integrity_sha256,
        byte_length: u64::try_from(bytes.len())
            .map_err(|_| "Retained Action bytes exceed the size limit".to_string())?,
    };
    atomic_write_bytes(&bytes_path, &bytes, false)?;
    let metadata_value = serde_json::to_value(&metadata)
        .map_err(|error| format!("Could not serialize retained Action metadata: {error}"))?;
    if let Err(error) = atomic_write_json(&metadata_path, &metadata_value, false) {
        let _ = fs::remove_file(&bytes_path);
        sync_directory(transactions);
        return Err(error);
    }
    Ok(())
}

fn read_retained_artifact(
    transactions: &Path,
    request: &ActionTransactionPrepareRequest,
) -> Result<Vec<u8>, String> {
    let metadata = read_retained_metadata(transactions, &request.command_id, request.generation)?;
    if metadata.project_context_id != request.authority.project_context_id
        || metadata.launch_operation_id != request.authority.launch_operation_id
        || metadata.action_id != request.authority.action_id
        || metadata.managed_path != request.retained_artifact.managed_path
        || metadata.original_revision != request.retained_artifact.original_revision
        || metadata.integrity_sha256 != request.retained_artifact.integrity_sha256
    {
        return Err("Retained Action history identity does not match transaction".to_string());
    }
    verify_retained_metadata_bytes(transactions, &metadata)
}

fn read_retained_metadata(
    transactions: &Path,
    command_id: &str,
    generation: u64,
) -> Result<RetainedActionArtifactMetadata, String> {
    let metadata_path = retained_metadata_path(transactions, command_id, generation)?;
    reject_symlink(&metadata_path, "retained Action metadata")?;
    if !metadata_path.is_file() {
        return Err("Retained Action history artifact was not found".to_string());
    }
    let metadata = serde_json::from_value::<RetainedActionArtifactMetadata>(read_json_bounded(
        &metadata_path,
    )?)
    .map_err(|error| format!("Invalid retained Action metadata: {error}"))?;
    validate_transaction_text(&metadata.project_context_id, "retained project context ID")?;
    validate_transaction_text(
        &metadata.launch_operation_id,
        "retained launch operation ID",
    )?;
    validate_transaction_text(&metadata.command_id, "retained history command ID")?;
    validate_transaction_text(&metadata.original_revision, "retained Action revision")?;
    validate_sha256(&metadata.integrity_sha256, "retained Action integrity")?;
    let expected_path = format!("scripts/{}", managed_filename(&metadata.action_id)?);
    if metadata.schema_version != ACTION_TRANSACTION_SCHEMA_VERSION
        || metadata.state != "retained"
        || metadata.command_id != command_id
        || metadata.generation != generation
        || metadata.managed_path != expected_path
        || metadata.byte_length > MAX_FILE_BYTES
    {
        return Err("Invalid retained Action history metadata identity".to_string());
    }
    Ok(metadata)
}

fn verify_retained_metadata_bytes(
    transactions: &Path,
    metadata: &RetainedActionArtifactMetadata,
) -> Result<Vec<u8>, String> {
    let bytes_path = retained_bytes_path(transactions, &metadata.command_id, metadata.generation)?;
    reject_symlink(&bytes_path, "retained Action bytes")?;
    if !bytes_path.is_file() {
        return Err("Retained Action history artifact is incomplete".to_string());
    }
    let file_metadata = fs::metadata(&bytes_path)
        .map_err(|error| format!("Could not inspect retained Action bytes: {error}"))?;
    if file_metadata.len() > MAX_FILE_BYTES || file_metadata.len() != metadata.byte_length {
        return Err("Retained Action byte length does not match metadata".to_string());
    }
    let bytes = fs::read(&bytes_path)
        .map_err(|error| format!("Could not read retained Action bytes: {error}"))?;
    let integrity_sha256 = format!("{:x}", Sha256::digest(&bytes));
    if integrity_sha256 != metadata.integrity_sha256 {
        return Err("Retained Action integrity verification failed".to_string());
    }
    let value: Value = serde_json::from_slice(&bytes)
        .map_err(|error| format!("Could not parse retained Action bytes: {error}"))?;
    let validated = validate_document(value, Some(&metadata.action_id))?;
    if document_revision(&validated)? != metadata.original_revision {
        return Err("Retained Action revision verification failed".to_string());
    }
    Ok(bytes)
}

fn retained_artifact_stem(command_id: &str, generation: u64) -> Result<String, String> {
    validate_transaction_text(command_id, "history command ID")?;
    if generation == 0 {
        return Err("Action transaction generation must be positive".to_string());
    }
    Ok(format!(
        "retained-{:x}-{generation}",
        Sha256::digest(command_id.as_bytes())
    ))
}

fn retained_metadata_path(
    transactions: &Path,
    command_id: &str,
    generation: u64,
) -> Result<PathBuf, String> {
    Ok(transactions.join(format!(
        "{}.json",
        retained_artifact_stem(command_id, generation)?
    )))
}

fn retained_bytes_path(
    transactions: &Path,
    command_id: &str,
    generation: u64,
) -> Result<PathBuf, String> {
    Ok(transactions.join(format!(
        "{}.action",
        retained_artifact_stem(command_id, generation)?
    )))
}

fn released_history_path(
    transactions: &Path,
    command_id: &str,
    generation: u64,
) -> Result<PathBuf, String> {
    let retained_stem = retained_artifact_stem(command_id, generation)?;
    let identity = retained_stem
        .strip_prefix("retained-")
        .ok_or_else(|| "Invalid retained Action history identity".to_string())?;
    Ok(transactions.join(format!("released-{identity}.json")))
}

fn ensure_action_transactions_dir(root: &Path) -> Result<PathBuf, String> {
    let scripts = ensure_scripts_dir(root)?;
    let transactions = scripts.join(ACTION_TRANSACTIONS_DIR);
    if transactions.exists() {
        reject_symlink(&transactions, "Action transactions directory")?;
    }
    fs::create_dir_all(&transactions)
        .map_err(|error| format!("Could not create Action transactions directory: {error}"))?;
    let canonical = fs::canonicalize(&transactions)
        .map_err(|error| format!("Could not resolve Action transactions directory: {error}"))?;
    if !canonical.starts_with(&scripts) {
        return Err("Action transactions directory escapes active project".to_string());
    }
    Ok(canonical)
}

fn validate_transaction_token(token: &str) -> Result<(), String> {
    let uuid =
        Uuid::parse_str(token).map_err(|_| "Invalid Action transaction token".to_string())?;
    if uuid.hyphenated().to_string() != token || uuid.get_version_num() != 4 {
        return Err("Action transaction token must be a canonical UUID v4".to_string());
    }
    Ok(())
}

fn active_transaction_path(transactions: &Path, token: &str) -> Result<PathBuf, String> {
    validate_transaction_token(token)?;
    Ok(transactions.join(format!("active-{token}.json")))
}

fn committed_transaction_path(transactions: &Path, token: &str) -> Result<PathBuf, String> {
    validate_transaction_token(token)?;
    Ok(transactions.join(format!("committed-{token}.json")))
}

fn tombstone_path(transactions: &Path, token: &str) -> Result<PathBuf, String> {
    validate_transaction_token(token)?;
    Ok(transactions.join(format!("tombstone-{token}{SCRIPT_EXTENSION}")))
}

fn acknowledged_transaction_path(transactions: &Path, token: &str) -> Result<PathBuf, String> {
    validate_transaction_token(token)?;
    Ok(transactions.join(format!("acknowledged-{token}.json")))
}

fn active_transaction_paths(transactions: &Path) -> Result<impl Iterator<Item = PathBuf>, String> {
    let paths = fs::read_dir(transactions)
        .map_err(|error| format!("Could not scan Action transactions directory: {error}"))?
        .filter_map(Result::ok)
        .filter(|entry| entry.file_name().to_string_lossy().starts_with("active-"))
        .map(|entry| entry.path())
        .collect::<Vec<_>>();
    Ok(paths.into_iter())
}

fn reject_replayed_transaction_token(transactions: &Path, token: &str) -> Result<(), String> {
    for name in [
        format!("active-{token}.json"),
        format!("committed-{token}.json"),
        format!("tombstone-{token}{SCRIPT_EXTENSION}"),
        format!("acknowledged-{token}.json"),
    ] {
        if transactions.join(name).exists() {
            return Err("Replayed Action transaction token".to_string());
        }
    }
    Ok(())
}

fn validate_transaction_text(value: &str, label: &str) -> Result<(), String> {
    if value.is_empty()
        || value.chars().count() > MAX_TRANSACTION_TEXT_CHARS
        || value.chars().any(char::is_control)
    {
        Err(format!("Invalid {label}"))
    } else {
        Ok(())
    }
}

fn validate_sha256(value: &str, label: &str) -> Result<(), String> {
    if value.len() == 64 && value.bytes().all(|byte| byte.is_ascii_hexdigit()) {
        Ok(())
    } else {
        Err(format!("Invalid {label}"))
    }
}

pub fn migrate_saved_projects(
    source_root: &Path,
    destination_root: &Path,
) -> Result<ScriptLibraryMigration, String> {
    let source_root = canonical_saved_project_root(source_root)?;
    let destination_root = canonical_saved_project_root(destination_root)?;
    let destination_scripts = ensure_scripts_dir(&destination_root)?;
    let mut result = ScriptLibraryMigration::default();
    let source_scan = scan_root(&source_root)?;
    result.skipped_invalid = source_scan.skipped_invalid_count;
    result.diagnostics.extend(source_scan.diagnostics);
    let source_scripts = source_root.join("scripts");
    if !source_scripts.exists() {
        return Ok(result);
    }
    let mut ids = source_scan
        .rows
        .into_iter()
        .map(|row| row.id)
        .collect::<Vec<_>>();
    ids.sort();
    for id in ids {
        let source = read_valid_managed(&source_root, &id)?;
        let destination_path = destination_scripts.join(managed_filename(&id)?);
        if !destination_path.exists() {
            atomic_write_json(&destination_path, &source, false)?;
            result.copied += 1;
            continue;
        }
        let destination = read_json_bounded(&destination_path)
            .ok()
            .and_then(|value| validate_document(value, Some(&id)).ok());
        if destination.as_ref() == Some(&source) {
            result.deduplicated += 1;
            continue;
        }
        let mut remapped = source.clone();
        let remapped_id = Uuid::new_v4().to_string();
        remapped
            .as_object_mut()
            .ok_or_else(|| "Invalid source script".to_string())?
            .insert("id".into(), Value::String(remapped_id.clone()));
        let remapped = validate_document(remapped, Some(&remapped_id))?;
        atomic_write_json(
            &destination_scripts.join(managed_filename(&remapped_id)?),
            &remapped,
            false,
        )?;
        result.remapped += 1;
    }
    // quick-261023-o3n: carry the per-layer Studio script snapshots
    // (`scripts/<layerId>/<trackId>-v1.snap`) into the new package. This runs
    // AFTER the managed-script loop, so a managed-script failure aborts before
    // any snapshot write. A snapshot read/write failure is propagated on
    // purpose: `project_save_as_with_script_library` rolls the destination
    // package back when `migrate_active` fails, so a failed copy is loud, not
    // silent.
    result.snapshots_copied = crate::services::studio_script_snapshot::migrate_package_snapshots(
        &source_root,
        &destination_root,
    )
    .map_err(|error| {
        format!(
            "Could not copy the Studio script snapshots: {}",
            error.label()
        )
    })?;
    Ok(result)
}

fn scan_root(root: &Path) -> Result<ScriptLibraryScan, String> {
    let scripts = root.join("scripts");
    if !scripts.exists() {
        return Ok(ScriptLibraryScan {
            rows: vec![],
            skipped_invalid_count: 0,
            diagnostics: vec![],
        });
    }
    recover_prepared_transactions_before_scan(root)?;
    reconcile_retained_history_before_scan(root)
        .map_err(|error| format!("retained Action history recovery required: {error}"))?;
    reject_symlink(&scripts, "scripts directory")?;
    let canonical_scripts = fs::canonicalize(&scripts)
        .map_err(|error| format!("Could not resolve scripts directory: {error}"))?;
    if !canonical_scripts.starts_with(root) {
        return Err("Scripts directory escapes active project".to_string());
    }
    let mut candidates = fs::read_dir(&canonical_scripts)
        .map_err(|error| format!("Could not scan scripts directory: {error}"))?
        .filter_map(Result::ok)
        .filter(|entry| {
            entry
                .file_name()
                .to_string_lossy()
                .ends_with(SCRIPT_EXTENSION)
        })
        .collect::<Vec<_>>();
    candidates.sort_by_key(|entry| entry.file_name());
    let mut rows = Vec::new();
    let mut diagnostics = Vec::new();
    for entry in candidates.into_iter().take(MAX_CANDIDATES) {
        let filename = entry.file_name().to_string_lossy().to_string();
        let path = entry.path();
        let result = (|| {
            reject_symlink(&path, "managed script")?;
            if !entry
                .file_type()
                .map_err(|error| error.to_string())?
                .is_file()
            {
                return Err("Managed script is not a regular file".to_string());
            }
            let expected_id = filename
                .strip_suffix(SCRIPT_EXTENSION)
                .ok_or_else(|| "Wrong managed extension".to_string())?;
            let bytes = fs::read(&path)
                .map_err(|error| format!("Could not read managed script: {error}"))?;
            if bytes.len() as u64 > MAX_FILE_BYTES {
                return Err("Managed script exceeds the size limit".to_string());
            }
            let value: Value = serde_json::from_slice(&bytes)
                .map_err(|error| format!("Could not parse managed script: {error}"))?;
            // D-16: a legacy-kind script is a refused row, not a silent skip.
            if value
                .get("kind")
                .and_then(Value::as_str)
                .is_some_and(|kind| kind == LEGACY_SCRIPT_KIND)
            {
                return Ok(row_from_legacy_document(&value, &bytes, expected_id));
            }
            let value = validate_document(value, Some(expected_id))?;
            row_from_document(&value, &bytes)
        })();
        match result {
            Ok(row) => rows.push(row),
            Err(message) => diagnostics.push(ScriptLibraryDiagnostic {
                code: "invalid-managed-script".into(),
                message,
                filename: Some(filename),
            }),
        }
    }
    rows.sort_by(|a, b| {
        b.created_at
            .cmp(&a.created_at)
            .then_with(|| a.id.cmp(&b.id))
    });
    Ok(ScriptLibraryScan {
        skipped_invalid_count: diagnostics.len(),
        rows,
        diagnostics,
    })
}

fn canonical_saved_project_root(root: &Path) -> Result<PathBuf, String> {
    let canonical = fs::canonicalize(root)
        .map_err(|error| format!("Could not resolve saved project root: {error}"))?;
    if !canonical.is_dir() {
        return Err("Saved project root is not a directory".to_string());
    }
    if canonical.file_name().and_then(|name| name.to_str()) == Some("temp-project") {
        return Err("Temporary projects cannot own scripts".to_string());
    }
    Ok(canonical)
}

fn ensure_scripts_dir(root: &Path) -> Result<PathBuf, String> {
    let scripts = root.join("scripts");
    if scripts.exists() {
        reject_symlink(&scripts, "scripts directory")?;
    }
    fs::create_dir_all(&scripts)
        .map_err(|error| format!("Could not create scripts directory: {error}"))?;
    let canonical = fs::canonicalize(&scripts)
        .map_err(|error| format!("Could not resolve scripts directory: {error}"))?;
    if !canonical.starts_with(root) {
        return Err("Scripts directory escapes active project".to_string());
    }
    Ok(canonical)
}

fn managed_filename(id: &str) -> Result<String, String> {
    let uuid = Uuid::parse_str(id).map_err(|_| "Invalid script ID".to_string())?;
    let canonical = uuid.hyphenated().to_string();
    if canonical != id || uuid.get_version_num() != 4 {
        return Err("Script ID must be a canonical UUID v4".to_string());
    }
    Ok(format!("{canonical}{SCRIPT_EXTENSION}"))
}

fn managed_path(root: &Path, id: &str) -> Result<PathBuf, String> {
    let scripts = ensure_scripts_dir(root)?;
    Ok(scripts.join(managed_filename(id)?))
}

fn read_managed_bytes(root: &Path, id: &str) -> Result<Vec<u8>, String> {
    let path = managed_path(root, id)?;
    reject_symlink(&path, "managed script")?;
    if !path.is_file() {
        return Err("Managed script was not found".to_string());
    }
    let canonical = fs::canonicalize(&path)
        .map_err(|error| format!("Could not resolve managed script: {error}"))?;
    if !canonical.starts_with(root.join("scripts")) {
        return Err("Managed script escapes active project".to_string());
    }
    let metadata = fs::metadata(&canonical)
        .map_err(|error| format!("Could not inspect managed script: {error}"))?;
    if metadata.len() > MAX_FILE_BYTES {
        return Err("Managed script exceeds the size limit".to_string());
    }
    fs::read(&canonical).map_err(|error| format!("Could not read managed script: {error}"))
}

fn read_valid_managed(root: &Path, id: &str) -> Result<Value, String> {
    let bytes = read_managed_bytes(root, id)?;
    let value = serde_json::from_slice(&bytes)
        .map_err(|error| format!("Could not parse managed script: {error}"))?;
    validate_document(value, Some(id))
}

fn read_json_bounded(path: &Path) -> Result<Value, String> {
    let metadata =
        fs::metadata(path).map_err(|error| format!("Could not inspect managed script: {error}"))?;
    if metadata.len() > MAX_FILE_BYTES {
        return Err("Managed script exceeds the size limit".to_string());
    }
    let bytes =
        fs::read(path).map_err(|error| format!("Could not read managed script: {error}"))?;
    serde_json::from_slice(&bytes)
        .map_err(|error| format!("Could not parse managed script: {error}"))
}

pub(crate) fn validate_document(value: Value, expected_id: Option<&str>) -> Result<Value, String> {
    let object = value
        .as_object()
        .ok_or_else(|| "Script document must be an object".to_string())?;
    if object.get("kind").and_then(Value::as_str) != Some(SCRIPT_KIND) {
        return Err("Invalid script kind".to_string());
    }
    let engine_id = object
        .get("engineId")
        .and_then(Value::as_str)
        .filter(|id| *id == SCRIPT_ENGINE_ID_AQUARELLE)
        .ok_or_else(|| "Invalid script engineId".to_string())?;
    if object.get("schemaVersion").and_then(Value::as_u64) != Some(SCRIPT_VERSION) {
        return Err("Unsupported script schemaVersion".to_string());
    }
    let id = object
        .get("id")
        .and_then(Value::as_str)
        .ok_or_else(|| "Missing script ID".to_string())?;
    managed_filename(id)?;
    if expected_id.is_some_and(|expected| expected != id) {
        return Err("Filename and JSON script ID do not match".to_string());
    }
    normalize_name(
        object
            .get("name")
            .and_then(Value::as_str)
            .ok_or_else(|| "Missing script name".to_string())?,
    )?;
    let created_at = validate_date(object.get("createdAt"), "createdAt")?;
    let updated_at = validate_date(object.get("updatedAt"), "updatedAt")?;
    if updated_at < created_at {
        return Err("updatedAt must not precede createdAt".to_string());
    }
    validate_source(object.get("source"))?;
    validate_thumbnail(object.get("thumbnail"))?;
    validate_brush_pack(object.get("brushPack"))?;
    validate_strokes(object.get("strokes"), engine_id)?;
    Ok(value)
}

fn validate_source(value: Option<&Value>) -> Result<(), String> {
    let source = value
        .and_then(Value::as_object)
        .ok_or_else(|| "Invalid source metadata".to_string())?;
    for key in ["projectName", "layerId", "layerName"] {
        bounded_text(source.get(key), key, MAX_METADATA_CHARS)?;
    }
    for key in ["sourceFrame", "displayFrame"] {
        non_negative_integer(source.get(key), key)?;
    }
    for key in ["width", "height"] {
        positive_integer(source.get(key), key, 16_384)?;
    }
    let background = source
        .get("background")
        .and_then(Value::as_object)
        .ok_or_else(|| "Invalid background metadata".to_string())?;
    match background.get("background").and_then(Value::as_str) {
        Some("transparent" | "white" | "canvas1" | "canvas2" | "canvas3") => {}
        Some(s) if s.starts_with("paper/") => {}
        _ => return Err("Invalid background mode".to_string()),
    }
    finite_range(background.get("grainStrength"), "grainStrength", 0.0, 1.0)?;
    if let Some(grain_scale) = background.get("grainScale") {
        finite_range(Some(grain_scale), "grainScale", 0.1, 10.0)?;
    }
    // quick 261222-tgt: optional paper emboss — absent OK, present must be
    // finite and in 0..2 (fail-closed like grainScale).
    if let Some(paper_emboss) = background.get("paperEmboss") {
        finite_range(Some(paper_emboss), "paperEmboss", 0.0, 2.0)?;
    }
    if let Some(color) = background.get("color") {
        if !color.is_string() {
            return Err("Invalid background color".to_string());
        }
    }
    Ok(())
}

fn validate_thumbnail(value: Option<&Value>) -> Result<(), String> {
    let thumb = value
        .and_then(Value::as_object)
        .ok_or_else(|| "Invalid thumbnail metadata".to_string())?;
    if thumb.get("mimeType").and_then(Value::as_str) != Some("image/webp") {
        return Err("Thumbnail MIME must be image/webp".to_string());
    }
    positive_integer(thumb.get("width"), "thumbnail width", 96)?;
    positive_integer(thumb.get("height"), "thumbnail height", 64)?;
    finite_range(thumb.get("quality"), "thumbnail quality", 0.75, 0.85)?;
    let data_url = thumb
        .get("dataUrl")
        .and_then(Value::as_str)
        .ok_or_else(|| "Missing thumbnail data URL".to_string())?;
    let encoded = data_url
        .strip_prefix("data:image/webp;base64,")
        .ok_or_else(|| "Thumbnail must be a WebP data URL".to_string())?;
    let bytes = decode_base64(encoded)?;
    if bytes.len() > MAX_THUMBNAIL_BYTES {
        return Err("Thumbnail exceeds the decoded size limit".to_string());
    }
    let (actual_width, actual_height) = validate_webp_payload(&bytes)?;
    let declared_width = thumb
        .get("width")
        .and_then(Value::as_u64)
        .ok_or_else(|| "Invalid thumbnail width".to_string())?;
    let declared_height = thumb
        .get("height")
        .and_then(Value::as_u64)
        .ok_or_else(|| "Invalid thumbnail height".to_string())?;
    if actual_width != declared_width || actual_height != declared_height {
        return Err("Thumbnail dimensions do not match the WebP payload".to_string());
    }
    Ok(())
}

fn validate_brush_pack(value: Option<&Value>) -> Result<(), String> {
    let pack = value
        .and_then(Value::as_object)
        .ok_or_else(|| "Invalid brushPack".to_string())?;
    if pack.get("kind").and_then(Value::as_str).is_none() {
        return Err("Invalid brushPack kind".to_string());
    }
    if pack.get("entries").and_then(Value::as_array).is_none() {
        return Err("Invalid brushPack entries".to_string());
    }
    Ok(())
}

/// Flattened StudioStroke list (55-05 D-23 field mapping).
/// 261027-klx: the watercolor engine is the only script writer, so `cuisson`
/// is always 0 and every non-Dry stroke is a primary. 261018-odm: Dry markers
/// are legal empty-pt entries that do not consume a brush slot.
/// 2026-12-28 (UAT fix): the quick 261217-s2u Photo placement markers are the
/// same shape — empty pts, engine.kind "photo" — and skip the brush slot and
/// point budget like Dry (they previously fell through to the primary
/// point-count error and refused every script containing a photo placement).
fn validate_strokes(value: Option<&Value>, engine_id: &str) -> Result<(), String> {
    let strokes = value
        .and_then(Value::as_array)
        .ok_or_else(|| "Invalid strokes".to_string())?;
    if strokes.is_empty() || strokes.len() > MAX_BRUSHES + MAX_BRUSHES * MAX_CONTINUATIONS {
        return Err("Stroke count is outside the supported range".to_string());
    }
    let mut total_points = 0usize;
    let mut brushes = 0usize;
    for stroke in strokes {
        let engine_kind = stroke
            .get("engine")
            .and_then(|e| e.get("kind"))
            .and_then(Value::as_str);
        if matches!(engine_kind, Some("dry" | "photo")) {
            validate_envelope_stroke(stroke, engine_id)?;
            continue;
        }
        total_points += validate_envelope_stroke(stroke, engine_id)?;
        brushes += 1;
        if brushes > MAX_BRUSHES {
            return Err("Too many brushes".to_string());
        }
        if total_points > MAX_TOTAL_POINTS {
            return Err("Script has too many total points".to_string());
        }
    }
    Ok(())
}

fn validate_envelope_stroke(value: &Value, engine_id: &str) -> Result<usize, String> {
    let stroke = value
        .as_object()
        .ok_or_else(|| "Invalid stroke".to_string())?;
    let pts = stroke
        .get("pts")
        .and_then(Value::as_array)
        .ok_or_else(|| "Invalid stroke pts".to_string())?;
    let is_dry = stroke
        .get("engine")
        .and_then(|e| e.get("kind"))
        .and_then(Value::as_str)
        == Some("dry");
    if is_dry {
        // Dry marker: empty pts, ticks 0, cuisson 0, brushId = aquarelle engine.
        if !pts.is_empty() {
            return Err("Dry marker must have zero points".to_string());
        }
        if stroke.get("ticks").and_then(Value::as_u64) != Some(0) {
            return Err("Dry marker ticks must be 0".to_string());
        }
        if stroke.get("cuisson").and_then(Value::as_u64) != Some(0) {
            return Err("Dry marker cuisson must be 0".to_string());
        }
        if !stroke.get("motion").is_some_and(Value::is_null) {
            return Err("Stroke motion must be null".to_string());
        }
        if stroke.get("brushId").and_then(Value::as_str) != Some(SCRIPT_ENGINE_ID_AQUARELLE) {
            return Err("Invalid stroke brushId".to_string());
        }
        if stroke
            .get("toolOverrides")
            .and_then(Value::as_object)
            .is_some_and(|map| !map.is_empty())
        {
            return Err("Dry marker toolOverrides must be empty".to_string());
        }
        if stroke.get("traceSeed").and_then(Value::as_f64) != Some(0.0) {
            return Err("Dry marker traceSeed must be 0".to_string());
        }
        finite_number(stroke.get("recordedOrder"), "recordedOrder")?;
        if stroke.get("playFrame").is_some_and(|v| !v.is_null()) {
            return Err("Dry marker playFrame must be null".to_string());
        }
        if stroke.get("color").is_some_and(|v| !v.is_null()) {
            return Err("Dry marker color must be null".to_string());
        }
        validate_engine_payload_dry(stroke.get("engine"))?;
        return Ok(0);
    }
    let is_photo = stroke
        .get("engine")
        .and_then(|e| e.get("kind"))
        .and_then(Value::as_str)
        == Some("photo");
    if is_photo {
        // Photo placement marker (quick 261217-s2u): empty pts, ticks 0,
        // cuisson 0, brushId = aquarelle engine.
        if !pts.is_empty() {
            return Err("Photo marker must have zero points".to_string());
        }
        if stroke.get("ticks").and_then(Value::as_u64) != Some(0) {
            return Err("Photo marker ticks must be 0".to_string());
        }
        if stroke.get("cuisson").and_then(Value::as_u64) != Some(0) {
            return Err("Photo marker cuisson must be 0".to_string());
        }
        if !stroke.get("motion").is_some_and(Value::is_null) {
            return Err("Stroke motion must be null".to_string());
        }
        if stroke.get("brushId").and_then(Value::as_str) != Some(SCRIPT_ENGINE_ID_AQUARELLE) {
            return Err("Invalid stroke brushId".to_string());
        }
        if stroke
            .get("toolOverrides")
            .and_then(Value::as_object)
            .is_some_and(|map| !map.is_empty())
        {
            return Err("Photo marker toolOverrides must be empty".to_string());
        }
        if stroke.get("traceSeed").and_then(Value::as_f64) != Some(0.0) {
            return Err("Photo marker traceSeed must be 0".to_string());
        }
        finite_number(stroke.get("recordedOrder"), "recordedOrder")?;
        if stroke.get("playFrame").is_some_and(|v| !v.is_null()) {
            return Err("Photo marker playFrame must be null".to_string());
        }
        if stroke.get("color").is_some_and(|v| !v.is_null()) {
            return Err("Photo marker color must be null".to_string());
        }
        validate_engine_payload_photo(stroke.get("engine"))?;
        return Ok(0);
    }
    if pts.is_empty() || pts.len() > MAX_POINTS_PER_BRUSH {
        return Err("Primary stroke point count is outside the supported range".to_string());
    }
    for point in pts {
        validate_point(point)?;
        non_negative_integer(point.get("tick"), "tick")?;
    }
    non_negative_integer(stroke.get("ticks"), "ticks")?;
    // Aquarelle: cuisson is always 0 (diffusionFrames lives in the engine slot).
    if stroke.get("cuisson").and_then(Value::as_u64) != Some(0) {
        return Err("Aquarelle stroke cuisson must be 0".to_string());
    }
    if !stroke.get("motion").is_some_and(Value::is_null) {
        return Err("Stroke motion must be null".to_string());
    }
    if stroke.get("brushId").and_then(Value::as_str) != Some(engine_id) {
        return Err("Invalid stroke brushId".to_string());
    }
    if stroke.get("toolOverrides").and_then(Value::as_object).is_none() {
        return Err("Invalid stroke toolOverrides".to_string());
    }
    finite_number(stroke.get("traceSeed"), "traceSeed")?;
    finite_number(stroke.get("recordedOrder"), "recordedOrder")?;
    if let Some(play_frame) = stroke.get("playFrame") {
        if !play_frame.is_null() {
            non_negative_integer(Some(play_frame), "playFrame")?;
        }
    }
    if let Some(color) = stroke.get("color") {
        if !color.is_null()
            && !color.as_str().is_some_and(|value| {
                value.len() == 7
                    && value.starts_with('#')
                    && value[1..].chars().all(|c| c.is_ascii_hexdigit())
            })
        {
            return Err("Invalid stroke color".to_string());
        }
    }
    validate_engine_payload(stroke.get("engine"))?;
    Ok(pts.len())
}

fn validate_engine_payload(value: Option<&Value>) -> Result<(), String> {
    let engine = value
        .and_then(Value::as_object)
        .ok_or_else(|| "Invalid engine payload".to_string())?;
    validate_engine_payload_aquarelle(engine)
}

/// 261018-odm: aquarelle stroke engine-slot guard (AquarelleStrokePayload).
/// quick 261225-hvk: the accepted tool set equals the payload AquarelleTool
/// union (brush | watercolor | water | blender | lift | photoPrint) — a
/// recorded blender stroke saves and reloads, watercolor is reconciled, and
/// the removed rail pen tool refuses on the clean break.
/// quick 261228-obg: the union also carries photoPrint (the photo reveal
/// stroke) — a recorded reveal stroke saves and reloads.
fn validate_engine_payload_aquarelle(engine: &serde_json::Map<String, Value>) -> Result<(), String> {
    match engine.get("tool").and_then(Value::as_str) {
        Some("brush" | "watercolor" | "water" | "blender" | "lift" | "photoPrint") => {}
        _ => return Err("Invalid stroke tool".to_string()),
    }
    if let Some(color) = engine.get("color") {
        if !color.is_null()
            && !color.as_str().is_some_and(|value| {
                value.len() == 7
                    && value.starts_with('#')
                    && value[1..].chars().all(|c| c.is_ascii_hexdigit())
            })
        {
            return Err("Invalid stroke color".to_string());
        }
    }
    let params = engine
        .get("params")
        .and_then(Value::as_object)
        .ok_or_else(|| "Invalid stroke params".to_string())?;
    for (key, value) in params {
        if !value.as_f64().is_some_and(|n| n.is_finite()) {
            return Err(format!("Invalid stroke param: {key}"));
        }
    }
    let brush_id = engine
        .get("brushId")
        .and_then(Value::as_str)
        .filter(|s| !s.is_empty())
        .ok_or_else(|| "Invalid brushId".to_string())?;
    let _ = brush_id;
    non_negative_integer(engine.get("timestamp"), "timestamp")?;
    if let Some(value) = engine.get("toolOverrides") {
        if !value.is_object() {
            return Err("Invalid toolOverrides".to_string());
        }
    }
    if let Some(value) = engine.get("mutationId") {
        non_negative_integer(Some(value), "mutationId")?;
    }
    if let Some(value) = engine.get("playFrame") {
        non_negative_integer(Some(value), "playFrame")?;
    }
    if let Some(value) = engine.get("diffusionFrames") {
        positive_integer(Some(value), "diffusionFrames", 600)?;
    }
    Ok(())
}

/// 261018-odm: aquarelle Dry-marker engine-slot guard (AquarelleDryEvent).
fn validate_engine_payload_dry(value: Option<&Value>) -> Result<(), String> {
    let engine = value
        .and_then(Value::as_object)
        .ok_or_else(|| "Invalid engine payload".to_string())?;
    if engine.get("kind").and_then(Value::as_str) != Some("dry") {
        return Err("Invalid dry marker kind".to_string());
    }
    non_negative_integer(engine.get("tick"), "tick")?;
    finite_number(engine.get("recordedOrder"), "recordedOrder")?;
    Ok(())
}

/// quick 261217-s2u: aquarelle Photo-marker engine-slot guard
/// (AquarellePhotoEvent). Mirrors the TS `isEnginePayloadAquarellePhoto`
/// guard: a recorded photo placement travels as an empty-pt stroke whose
/// engine slot carries `kind: "photo"` — it must save and reload beside the
/// strokes (2026-12-28 fix: it fell through to the primary point-count error
/// and refused every script containing a photo placement).
fn validate_engine_payload_photo(value: Option<&Value>) -> Result<(), String> {
    let engine = value
        .and_then(Value::as_object)
        .ok_or_else(|| "Invalid engine payload".to_string())?;
    if engine.get("kind").and_then(Value::as_str) != Some("photo") {
        return Err("Invalid photo marker kind".to_string());
    }
    non_negative_integer(engine.get("tick"), "tick")?;
    finite_number(engine.get("recordedOrder"), "recordedOrder")?;
    non_negative_integer(engine.get("photoId"), "photoId")?;
    non_negative_integer(engine.get("playFrame"), "playFrame")?;
    for key in ["keyId", "sourceRef"] {
        if engine
            .get(key)
            .and_then(Value::as_str)
            .filter(|text| !text.is_empty())
            .is_none()
        {
            return Err(format!("Invalid {key}"));
        }
    }
    let transform = engine
        .get("transform")
        .and_then(Value::as_object)
        .ok_or_else(|| "Invalid photo transform".to_string())?;
    finite_number(transform.get("x"), "transform.x")?;
    finite_number(transform.get("y"), "transform.y")?;
    finite_number(transform.get("rotation"), "transform.rotation")?;
    for key in ["scaleX", "scaleY"] {
        match transform.get(key).and_then(Value::as_f64) {
            Some(scale) if scale.is_finite() && scale != 0.0 => {}
            _ => return Err(format!("Invalid transform.{key}")),
        }
    }
    finite_range(engine.get("opacity"), "opacity", 0.0, 1.0)?;
    match engine.get("projectWidth").and_then(Value::as_f64) {
        Some(width) if width.is_finite() && width > 0.0 => {}
        _ => return Err("Invalid projectWidth".to_string()),
    }
    match engine.get("blendMode").and_then(Value::as_str) {
        Some("normal" | "screen" | "multiply" | "overlay" | "add") => {}
        _ => return Err("Invalid photo blendMode".to_string()),
    }
    finite_range(engine.get("reliefDepth"), "reliefDepth", 0.0, 1.0)?;
    finite_range(engine.get("hue"), "hue", -180.0, 180.0)?;
    finite_range(engine.get("saturation"), "saturation", -1.0, 1.0)?;
    finite_range(engine.get("contrast"), "contrast", -1.0, 1.0)?;
    finite_range(engine.get("exposure"), "exposure", -2.0, 2.0)?;
    Ok(())
}

fn validate_point(value: &Value) -> Result<(), String> {
    let point = value
        .as_object()
        .ok_or_else(|| "Invalid point".to_string())?;
    // Shared StudioPoint (55-05): x/y/p/tx/ty/tw + integer tick. No raw-ms,
    // no engine-private spd on the shared sample.
    for (key, min, max) in [
        ("x", -1_000_000.0, 1_000_000.0),
        ("y", -1_000_000.0, 1_000_000.0),
        // p: -1 is the aquarelle mouse sentinel (pushSample reports -1 when no
        // pen pressure is available).
        ("p", -1.0, 1.0),
        ("tx", -90.0, 90.0),
        ("ty", -90.0, 90.0),
        ("tw", -360.0, 360.0),
    ] {
        if key == "p" {
            let p = point.get(key).and_then(Value::as_f64);
            match p {
                Some(v) if v == -1.0 || (v.is_finite() && v >= 0.0 && v <= 1.0) => {}
                _ => return Err("Invalid p".to_string()),
            }
        } else {
            finite_range(point.get(key), key, min, max)?;
        }
    }
    Ok(())
}

fn finite_number(value: Option<&Value>, label: &str) -> Result<(), String> {
    match value.and_then(Value::as_f64) {
        Some(number) if number.is_finite() => Ok(()),
        _ => Err(format!("Invalid {label}")),
    }
}

fn row_from_document(value: &Value, exact_bytes: &[u8]) -> Result<ScriptLibraryRow, String> {
    let object = value
        .as_object()
        .ok_or_else(|| "Invalid script".to_string())?;
    // brushCount = number of groups = number of primaries (cuisson == 0).
    let brush_count = object["strokes"]
        .as_array()
        .map(|strokes| {
            strokes
                .iter()
                .filter(|stroke| {
                    !stroke
                        .get("cuisson")
                        .and_then(Value::as_u64)
                        .is_some_and(|value| value > 0)
                })
                .count()
        })
        .unwrap_or(0);
    Ok(ScriptLibraryRow {
        id: object["id"].as_str().unwrap().into(),
        revision: document_revision(value)?,
        integrity_sha256: format!("{:x}", Sha256::digest(exact_bytes)),
        name: object["name"].as_str().unwrap().into(),
        created_at: object["createdAt"].as_str().unwrap().into(),
        updated_at: object["updatedAt"].as_str().unwrap().into(),
        source: object["source"].clone(),
        thumbnail: object["thumbnail"].clone(),
        brush_count,
        refusal: None,
    })
}

/// D-16: a legacy-kind script stays visible as a refused row. Clean break means
/// the format refuses to parse — never that the app destroys or hides data.
fn row_from_legacy_document(
    value: &Value,
    exact_bytes: &[u8],
    expected_id: &str,
) -> ScriptLibraryRow {
    let object = value.as_object().cloned().unwrap_or_default();
    let text = |key: &str| -> String {
        object
            .get(key)
            .and_then(Value::as_str)
            .unwrap_or_default()
            .into()
    };
    ScriptLibraryRow {
        id: if object
            .get("id")
            .and_then(Value::as_str)
            .is_some_and(|id| managed_filename(id).is_ok())
        {
            text("id")
        } else {
            expected_id.to_string()
        },
        revision: document_revision(value).unwrap_or_else(|_| "legacy".into()),
        integrity_sha256: format!("{:x}", Sha256::digest(exact_bytes)),
        name: {
            let name = text("name");
            if name.is_empty() {
                "Legacy script".into()
            } else {
                name
            }
        },
        created_at: {
            let created = text("createdAt");
            if created.is_empty() {
                "1970-01-01T00:00:00Z".into()
            } else {
                created
            }
        },
        updated_at: {
            let updated = text("updatedAt");
            if updated.is_empty() {
                "1970-01-01T00:00:00Z".into()
            } else {
                updated
            }
        },
        source: object
            .get("source")
            .cloned()
            .unwrap_or_else(|| Value::Object(Default::default())),
        thumbnail: object
            .get("thumbnail")
            .cloned()
            .unwrap_or_else(|| Value::Object(Default::default())),
        brush_count: 0,
        refusal: Some("unreadable-legacy-script".into()),
    }
}

pub(crate) fn atomic_write_bytes(path: &Path, bytes: &[u8], replace: bool) -> Result<(), String> {
    if !replace && path.exists() {
        return Err("Managed artifact already exists".to_string());
    }
    if bytes.len() as u64 > MAX_FILE_BYTES {
        return Err("Managed artifact exceeds the size limit".to_string());
    }
    let parent = path
        .parent()
        .ok_or_else(|| "Managed artifact has no parent".to_string())?;
    reject_symlink(parent, "managed artifact directory")?;
    let temp = parent.join(format!(
        ".{}.{}.tmp",
        path.file_name()
            .and_then(|value| value.to_str())
            .unwrap_or("artifact"),
        Uuid::new_v4()
    ));
    let result = (|| {
        let mut file = OpenOptions::new()
            .write(true)
            .create_new(true)
            .open(&temp)
            .map_err(|error| format!("Could not create managed artifact temp file: {error}"))?;
        file.write_all(bytes)
            .map_err(|error| format!("Could not write managed artifact temp file: {error}"))?;
        file.sync_all()
            .map_err(|error| format!("Could not sync managed artifact temp file: {error}"))?;
        drop(file);
        fs::rename(&temp, path)
            .map_err(|error| format!("Could not atomically replace managed artifact: {error}"))?;
        sync_directory(parent);
        Ok(())
    })();
    if result.is_err() {
        let _ = fs::remove_file(&temp);
    }
    result
}

fn atomic_write_json(path: &Path, value: &Value, replace: bool) -> Result<(), String> {
    let bytes = serde_json::to_vec_pretty(value)
        .map_err(|error| format!("Could not serialize script: {error}"))?;
    atomic_write_bytes(path, &bytes, replace)
}

fn sync_directory(path: &Path) {
    if let Ok(directory) = File::open(path) {
        let _ = directory.sync_all();
    }
}
pub(crate) fn reject_symlink(path: &Path, label: &str) -> Result<(), String> {
    if path
        .symlink_metadata()
        .map(|m| m.file_type().is_symlink())
        .unwrap_or(false)
    {
        Err(format!("Symlinked {label} is not allowed"))
    } else {
        Ok(())
    }
}
fn normalize_name(value: &str) -> Result<String, String> {
    let value = value.nfc().collect::<String>().trim().to_string();
    if value.is_empty()
        || value.chars().count() > MAX_NAME_CHARS
        || value.chars().any(char::is_control)
    {
        Err("Invalid script name".into())
    } else {
        Ok(value)
    }
}
fn document_id(value: &Value) -> Result<String, String> {
    value
        .get("id")
        .and_then(Value::as_str)
        .map(str::to_string)
        .ok_or_else(|| "Missing script ID".into())
}
fn document_revision(value: &Value) -> Result<String, String> {
    let bytes = serde_json::to_vec(value)
        .map_err(|error| format!("Could not compute script revision: {error}"))?;
    Ok(format!("{:x}", Sha256::digest(bytes)))
}
fn require_revision(value: &Value, expected: &str) -> Result<(), String> {
    if document_revision(value)? == expected {
        Ok(())
    } else {
        Err("Script changed externally; refresh and try again".to_string())
    }
}
fn validate_date(
    value: Option<&Value>,
    label: &str,
) -> Result<DateTime<chrono::FixedOffset>, String> {
    let parsed = value
        .and_then(Value::as_str)
        .and_then(|value| DateTime::parse_from_rfc3339(value).ok())
        .ok_or_else(|| format!("Invalid {label}"))?;
    if parsed.timestamp_millis() < 0 || parsed.timestamp_millis() > 8_640_000_000_000_000 {
        return Err(format!("Invalid {label}"));
    }
    Ok(parsed)
}
fn bounded_text(value: Option<&Value>, label: &str, max: usize) -> Result<(), String> {
    value
        .and_then(Value::as_str)
        .filter(|v| {
            !v.trim().is_empty() && v.chars().count() <= max && !v.chars().any(char::is_control)
        })
        .map(|_| ())
        .ok_or_else(|| format!("Invalid {label}"))
}
fn finite_range(value: Option<&Value>, label: &str, min: f64, max: f64) -> Result<(), String> {
    value
        .and_then(Value::as_f64)
        .filter(|v| v.is_finite() && *v >= min && *v <= max)
        .map(|_| ())
        .ok_or_else(|| format!("Invalid {label}"))
}
fn non_negative_integer(value: Option<&Value>, label: &str) -> Result<(), String> {
    value
        .and_then(Value::as_u64)
        .filter(|v| *v <= 9_007_199_254_740_991)
        .map(|_| ())
        .ok_or_else(|| format!("Invalid {label}"))
}
fn positive_integer(value: Option<&Value>, label: &str, max: u64) -> Result<(), String> {
    value
        .and_then(Value::as_u64)
        .filter(|v| *v > 0 && *v <= max.min(9_007_199_254_740_991))
        .map(|_| ())
        .ok_or_else(|| format!("Invalid {label}"))
}
pub(crate) fn decode_base64(input: &str) -> Result<Vec<u8>, String> {
    if input.len() % 4 != 0 {
        return Err("Invalid thumbnail Base64".into());
    }
    let padding = input.bytes().rev().take_while(|byte| *byte == b'=').count();
    if padding > 2
        || input[..input.len().saturating_sub(padding)]
            .bytes()
            .any(|byte| !byte.is_ascii_alphanumeric() && byte != b'+' && byte != b'/')
        || input[..input.len().saturating_sub(padding)].contains('=')
    {
        return Err("Invalid thumbnail Base64".into());
    }
    let mut output = Vec::with_capacity(input.len() * 3 / 4);
    let mut buffer = 0u32;
    let mut bits = 0u8;
    for byte in input.bytes().take(input.len().saturating_sub(padding)) {
        let value = match byte {
            b'A'..=b'Z' => byte - b'A',
            b'a'..=b'z' => byte - b'a' + 26,
            b'0'..=b'9' => byte - b'0' + 52,
            b'+' => 62,
            b'/' => 63,
            _ => return Err("Invalid thumbnail Base64".into()),
        } as u32;
        buffer = (buffer << 6) | value;
        bits += 6;
        if bits >= 8 {
            bits -= 8;
            output.push((buffer >> bits) as u8);
            buffer &= (1 << bits) - 1;
        }
    }
    if bits > 0 && buffer != 0 {
        return Err("Non-canonical thumbnail Base64".into());
    }
    let expected_padding = match output.len() % 3 {
        1 => 2,
        2 => 1,
        _ => 0,
    };
    if padding != expected_padding {
        return Err("Non-canonical thumbnail Base64".into());
    }
    Ok(output)
}
pub(crate) fn validate_webp_payload(bytes: &[u8]) -> Result<(u64, u64), String> {
    if bytes.len() < 20 || &bytes[0..4] != b"RIFF" || &bytes[8..12] != b"WEBP" {
        return Err("Thumbnail is not a WebP payload".to_string());
    }
    let riff_size = u32::from_le_bytes(
        bytes[4..8]
            .try_into()
            .map_err(|_| "Truncated WebP RIFF header".to_string())?,
    ) as usize;
    let container_size = riff_size
        .checked_add(8)
        .ok_or_else(|| "Invalid WebP RIFF size".to_string())?;
    if container_size != bytes.len() {
        return Err("WebP RIFF length does not match the payload".to_string());
    }
    let mut offset = 12usize;
    let mut image_chunks = 0usize;
    while offset < bytes.len() {
        if bytes.len() - offset < 8 {
            return Err("Truncated WebP chunk header".to_string());
        }
        let kind = &bytes[offset..offset + 4];
        let chunk_size = u32::from_le_bytes(
            bytes[offset + 4..offset + 8]
                .try_into()
                .map_err(|_| "Truncated WebP chunk size".to_string())?,
        ) as usize;
        let data_start = offset + 8;
        let data_end = data_start
            .checked_add(chunk_size)
            .ok_or_else(|| "Invalid WebP chunk size".to_string())?;
        if data_end > bytes.len() {
            return Err("Truncated WebP chunk".to_string());
        }
        if matches!(kind, b"VP8 " | b"VP8L") {
            image_chunks += 1;
        }
        let padded_end = data_end
            .checked_add(chunk_size & 1)
            .ok_or_else(|| "Invalid WebP chunk padding".to_string())?;
        if padded_end > bytes.len() {
            return Err("Missing WebP chunk padding".to_string());
        }
        if chunk_size & 1 == 1 && bytes[data_end] != 0 {
            return Err("Invalid WebP chunk padding".to_string());
        }
        offset = padded_end;
    }
    if offset != bytes.len() || image_chunks != 1 {
        return Err("WebP must contain exactly one supported image chunk".to_string());
    }
    let reader =
        image::ImageReader::with_format(std::io::Cursor::new(bytes), image::ImageFormat::WebP);
    let image = reader
        .decode()
        .map_err(|error| format!("Thumbnail WebP could not be decoded: {error}"))?;
    Ok((u64::from(image.width()), u64::from(image.height())))
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    fn physical_document(bytes: Value) -> Value {
        json!({
            "realKeyRecords": [{
                "keyId": "k1",
                "appFrame": 0.0,
                "payload": {
                    "frameIndex": 0.0,
                    "appFrame": 0.0,
                    "bytes": bytes,
                    "width": 2.0,
                    "height": 2.0
                }
            }],
            "interpolation": { "enabled": false, "mode": "none" },
            "capacity": 1.0,
            "scriptMotion": { "deformation": 0.0, "position": 0.0 },
            "cursorAppFrame": 0.0
        })
    }

    #[test]
    fn canonical_physical_hash_accepts_base64_bytes() {
        // 52.1 (D-05): the canonical JSON form carries `bytes` as a bare base64
        // string (a raw Uint8Array cannot survive JSON.stringify). The Rust side
        // decodes base64 → raw bytes before hashing, mirroring the TS
        // buildFrameBytesToken over the raw Uint8Array — so both boundaries hash
        // the same raw bytes and the token is identical.
        let document = physical_document(json!("dGVzdA==")); // "test" = [0x74, 0x65, 0x73, 0x74]
        let first = canonical_physical_hash(&document).expect("base64 bytes must parse");
        let second = canonical_physical_hash(&document).expect("base64 bytes must parse");
        assert_eq!(first, second, "hash must be deterministic");
    }

    #[test]
    fn canonical_physical_hash_rejects_array_bytes() {
        // The pre-fix array parse would fail closed on every Script Apply; the
        // canonical form is base64, so a JSON number array must be rejected.
        let document = physical_document(json!([116, 101, 115, 116]));
        assert!(canonical_physical_hash(&document).is_err());
    }

    #[test]
    fn canonical_physical_hash_accepts_media_reference_records() {
        // quick 261230-gft: reference-only records carry `media` and no
        // `bytes`; the TS encoder emits the `m<enc(relativePath)><enc(digest)>;`
        // carrier term. Without the Rust mirror the prepare failed with the
        // same "payload bytes is malformed" error as the JSON transport bug.
        let digest = "a".repeat(64);
        let mut document = physical_document(json!("dGVzdA=="));
        document["realKeyRecords"][0]["payload"] = json!({
            "frameIndex": 0.0,
            "appFrame": 0.0,
            "media": {
                "relativePath": "frames/layer-1/k1.webp",
                "digest": digest
            },
            "width": 2.0,
            "height": 2.0
        });
        let first = canonical_physical_hash(&document).expect("media reference must parse");
        let second = canonical_physical_hash(&document).expect("media reference must parse");
        assert_eq!(first, second, "hash must be deterministic");
        let source = canonical_physical_source(&document).expect("media reference must parse");
        let expected_term = format!(
            "m{}{};",
            canonical_string("frames/layer-1/k1.webp"),
            canonical_string(&digest)
        );
        assert!(
            source.contains(&expected_term),
            "media carrier term must appear in the canonical source"
        );
    }

    // ---- 261030-ey9: motion rotation/scale are conditional canonical terms ----

    fn motion_document(motion: Value) -> Value {
        let mut document = physical_document(json!("dGVzdA=="));
        document["loopClips"] = json!([{
            "loopId": "l1",
            "placementStart": 0.0,
            "sourceKeyIds": ["k1"],
            "repeat": 1.0,
            "mode": "progressive",
            "scriptId": "s1",
            "motion": motion,
            "overrideColor": null,
            "syncState": "synchronized",
            "provenanceState": "attached",
            "phaseOrigin": 0.0,
            "originalEndExclusive": 1.0,
            "visibleRanges": [{ "start": 0.0, "endExclusive": 1.0 }],
            "frameOverrides": []
        }]);
        document
    }

    #[test]
    fn canonical_physical_hash_ignores_zero_motion_rotation_and_scale() {
        let plain = motion_document(json!({ "deformation": 5.0, "position": 10.0 }));
        let zeroed = motion_document(json!({
            "deformation": 5.0, "position": 10.0, "rotation": 0.0, "scale": 0.0
        }));
        assert_eq!(
            canonical_physical_hash(&plain).expect("plain"),
            canonical_physical_hash(&zeroed).expect("zeroed"),
            "absent and zero rigid channels must encode byte-identically"
        );
    }

    #[test]
    fn canonical_physical_hash_changes_on_nonzero_motion_rotation_or_scale() {
        let plain = canonical_physical_hash(&motion_document(json!({ "deformation": 5.0, "position": 10.0 })))
            .expect("plain");
        let rotated = canonical_physical_hash(&motion_document(json!({
            "deformation": 5.0, "position": 10.0, "rotation": 30.0
        })))
        .expect("rotated");
        let scaled = canonical_physical_hash(&motion_document(json!({
            "deformation": 5.0, "position": 10.0, "scale": 40.0
        })))
        .expect("scaled");
        assert_ne!(rotated, plain, "a nonzero rotation must change the source");
        assert_ne!(scaled, plain, "a nonzero scale must change the source");
        assert_ne!(scaled, rotated, "rotation and scale occupy distinct ordinals");
    }

    #[test]
    fn canonical_physical_hash_applies_the_same_rule_to_script_motion() {
        let mut plain = physical_document(json!("dGVzdA=="));
        plain["scriptMotion"] = json!({ "deformation": 5.0, "position": 10.0 });
        let mut zeroed = plain.clone();
        zeroed["scriptMotion"] = json!({ "deformation": 5.0, "position": 10.0, "rotation": 0.0, "scale": 0.0 });
        let mut rotated = plain.clone();
        rotated["scriptMotion"] = json!({ "deformation": 5.0, "position": 10.0, "rotation": 30.0 });
        let plain_hash = canonical_physical_hash(&plain).expect("plain");
        assert_eq!(canonical_physical_hash(&zeroed).expect("zeroed"), plain_hash);
        assert_ne!(canonical_physical_hash(&rotated).expect("rotated"), plain_hash);
    }

    // ---- 59-01 (REL-02): cross-language canonical parity, Rust half ----

    /// The fixture is the shared cross-language authority: its `expectedProject`
    /// values are frozen literals produced ONCE from the TypeScript encoder.
    /// This is the guard's decisive recompute-and-compare step — a caller hash
    /// derived from the same document must equal the recomputed canonical hash.
    const RAIL_MOTION_CANONICAL_FIXTURE: &str =
        include_str!("../../../src/lib/__fixtures__/railMotionCanonical.golden.json");

    #[test]
    fn rail_motion_canonical_parity() {
        let fixture: Value =
            serde_json::from_str(RAIL_MOTION_CANONICAL_FIXTURE).expect("golden fixture must parse");
        let documents = fixture["documents"]
            .as_array()
            .expect("golden fixture must carry a documents array");
        let names: Vec<&str> = documents
            .iter()
            .map(|entry| entry["name"].as_str().expect("golden fixture name"))
            .collect();
        assert_eq!(
            names,
            vec![
                "rail-kind",
                "untouched",
                "rail-kind-script",
                "rail-motion",
                "rail-motion-empty",
                "rail-motion-ordering",
                "rail-motion-exponent",
                "rail-motion-easings",
                "rail-motion-channel-wiggle",
            ],
            "golden fixture must carry the nine frozen cross-language documents"
        );
        for entry in documents {
            let name = entry["name"].as_str().expect("golden fixture name");
            let document = &entry["document"];
            let expected_source = entry["expectedSource"]
                .as_str()
                .expect("golden fixture expectedSource");
            let expected_project = entry["expectedProject"]
                .as_str()
                .expect("golden fixture expectedProject");
            // Compare the SOURCE first: a term-order or phantom-term regression
            // names the offending term instead of only moving an opaque hash.
            let source = canonical_physical_source(document)
                .unwrap_or_else(|error| panic!("{name}: canonical source failed: {error}"));
            assert_eq!(
                source, expected_source,
                "{name}: canonical source diverged from the TS authority"
            );
            // The guard compares the caller-supplied hash against the recomputed
            // canonical project equality; the fixture's frozen literal IS the
            // caller-supplied hash the TypeScript side would send.
            let recomputed = canonical_physical_hash(document)
                .unwrap_or_else(|error| panic!("{name}: canonical hash failed: {error}"));
            assert_eq!(
                recomputed, expected_project,
                "{name}: recomputed project equality diverged from the TS authority"
            );
        }
    }

    #[test]
    fn rail_motion_canonical_parity_emits_the_motion_term_at_the_reserved_ordinal() {
        let fixture: Value =
            serde_json::from_str(RAIL_MOTION_CANONICAL_FIXTURE).expect("golden fixture must parse");
        let entry = fixture["documents"]
            .as_array()
            .expect("golden fixture must carry a documents array")
            .iter()
            .find(|entry| entry["name"].as_str() == Some("rail-motion"))
            .expect("golden fixture must carry the rail-motion document");
        let document = &entry["document"];
        // This document is the exact runtime combination this phase exists to
        // repair: a reveal Loop Clip AND a motion-bearing rail, recomputed by
        // the guard and compared against the TypeScript authority.
        assert_eq!(
            document["loopClips"][0]["railKind"].as_str(),
            Some("reveal"),
            "the motion fixture must exercise a reveal clip"
        );
        assert_eq!(
            document["railMotions"]
                .as_array()
                .expect("motion fixture railMotions")
                .len(),
            1,
            "the motion fixture must exercise a motion-bearing rail"
        );

        let source = canonical_physical_source(document).expect("motion canonical source");
        // The ordinal is asserted on the RUST-computed source, not the fixture
        // literal: an insertion in the wrong branch of canonical_physical_source
        // then fails even if the fixture were accidentally regenerated.
        let loops_at = source.find("loops:").expect("loops term");
        let motions_at = source.find("rail-motions:").expect("rail-motions term");
        let breaks_at = source.find("incoming-breaks:").expect("incoming-breaks term");
        assert!(
            loops_at < motions_at,
            "rail-motions must follow loops: {source}"
        );
        assert!(
            motions_at < breaks_at,
            "rail-motions must precede incoming-breaks: {source}"
        );
        assert_eq!(
            source.matches("rail-motions:").count(),
            1,
            "the motion term must be emitted exactly once"
        );

        let expected_project = entry["expectedProject"]
            .as_str()
            .expect("golden fixture expectedProject");
        assert_eq!(
            canonical_physical_hash(document).expect("guard recompute"),
            expected_project,
            "the guard's recompute-and-compare step must accept a reveal clip carrying motion"
        );
    }

    #[test]
    fn rail_motion_canonical_parity_rejects_malformed_motion_before_the_guard_compares() {
        // T-59-12: malformed input must fail closed with a field-naming error
        // BEFORE the guard's hash comparison, never as a misleading mismatch.
        let mut document = physical_document(json!("dGVzdA=="));
        document["railMotions"] = json!([{
            "railId": "rail",
            "anchorKeyId": "k1",
            "channels": [{
                "id": "bogus",
                "keys": [{ "frame": 0, "value": 1, "easing": "ease", "wiggle": 0 }]
            }]
        }]);
        let error = canonical_physical_hash(&document)
            .expect_err("an unknown channel id must fail closed");
        assert!(
            error.contains("channel"),
            "the error must name the channel field: {error}"
        );
        assert!(
            !error.contains("does not match the canonical physical document"),
            "malformed input must fail before the guard comparison: {error}"
        );
    }

    // ---- 59-04 (MOTN-12 / REL-02): Rust mirror of the rail-motion term ----

    fn rail_motion_document(rail_motions: Value) -> Value {
        let mut document = physical_document(json!("dGVzdA=="));
        document["railMotions"] = rail_motions;
        document
    }

    fn rail_motion_record(rail_id: &str, channels: Value) -> Value {
        json!({ "railId": rail_id, "anchorKeyId": "k1", "channels": channels })
    }

    fn scale_rotation_record(rail_id: &str, scale_first: bool) -> Value {
        let scale = json!({
            "id": "scale",
            "wiggle": 0,
            "wiggleGlobal": true,
            "keys": [{ "frame": 0, "value": 1, "easing": "ease", "wiggle": 0 }]
        });
        let rotation = json!({
            "id": "rotation",
            "wiggle": 0,
            "wiggleGlobal": true,
            "keys": [{ "frame": 4, "value": 30, "easing": "hold", "wiggle": 0 }]
        });
        let channels = if scale_first {
            json!([scale, rotation])
        } else {
            json!([rotation, scale])
        };
        rail_motion_record(rail_id, channels)
    }

    /// 261108-gh0: one scale channel with the given channel-level members
    /// merged in, so a test can express "absent", "only wiggle",
    /// "only wiggleGlobal", "both" and every present-but-invalid shape.
    fn rail_motion_channel_with_members(members: Value) -> Value {
        let mut channel = json!({
            "id": "scale",
            "keys": [{ "frame": 0, "value": 1, "easing": "ease", "wiggle": 0 }]
        });
        if let (Some(target), Some(extra)) = (channel.as_object_mut(), members.as_object()) {
            for (member, value) in extra {
                target.insert(member.clone(), value.clone());
            }
        }
        channel
    }

    #[test]
    fn canonical_rail_motions_absent_or_empty_adds_no_term() {
        // D-29 idiom: an absent or empty collection is semantically identical to
        // a pre-Phase-59 document and must contribute no bytes, so every
        // existing project value keeps its exact revision.
        let absent = physical_document(json!("dGVzdA=="));
        let empty = rail_motion_document(json!([]));
        let absent_source = canonical_physical_source(&absent).expect("absent collection");
        let empty_source = canonical_physical_source(&empty).expect("empty collection");
        assert!(
            !absent_source.contains("rail-motions:"),
            "an absent collection must add no term: {absent_source}"
        );
        assert_eq!(
            empty_source, absent_source,
            "an empty collection must encode byte-identically to absence"
        );
    }

    #[test]
    fn canonical_rail_motions_emits_the_typescript_byte_format() {
        let document = rail_motion_document(json!([scale_rotation_record("rail", true)]));
        let source = canonical_physical_source(&document).expect("valid rail motion document");
        // 261108-gh0: each channel id string is followed by the channel wiggle
        // number and the wiggleGlobal boolean before the key count. Both halves
        // here carry the defaults, so the inserted bytes are
        // `n0000000000000000;1;`.
        let expected = "rail-motions:1:s4:rail;s2:k1;2:s5:scale;n0000000000000000;1;1:n0000000000000000;n3ff0000000000000;s4:ease;n0000000000000000;s8:rotation;n0000000000000000;1;1:n4010000000000000;n403e000000000000;s4:hold;n0000000000000000;";
        assert!(
            source.contains(expected),
            "rail-motions term diverged from the TypeScript byte format: {source}"
        );
    }

    // 261108-gh0: absence is never a rejection. A stored pre-gh0 channel (no
    // members) and every partial shape must open and re-encode with the
    // defaults materialized, exactly like the TS tolerant read.
    #[test]
    fn canonical_rail_motions_tolerantly_defaults_absent_channel_wiggle_members() {
        let default_expected = "s5:scale;n0000000000000000;1;1:";
        let shapes: Vec<(&str, Value)> = vec![
            ("omits both", rail_motion_channel_with_members(json!({}))),
            (
                "only wiggle",
                rail_motion_channel_with_members(json!({ "wiggle": 0 })),
            ),
            (
                "only wiggleGlobal",
                rail_motion_channel_with_members(json!({ "wiggleGlobal": true })),
            ),
            (
                "both at defaults",
                rail_motion_channel_with_members(json!({ "wiggle": 0, "wiggleGlobal": true })),
            ),
        ];
        for (label, channel) in shapes {
            let document =
                rail_motion_document(json!([rail_motion_record("rail", json!([channel]))]));
            let source = canonical_physical_source(&document)
                .unwrap_or_else(|error| panic!("{label}: absent members must be tolerated: {error}"));
            assert!(
                source.contains(default_expected),
                "{label}: the encoder must materialize the default members: {source}"
            );
        }

        // A partial shape keeps the PRESENT member and defaults only the absent one.
        let partial = rail_motion_document(json!([rail_motion_record(
            "rail",
            json!([rail_motion_channel_with_members(json!({ "wiggle": 12 }))])
        )]));
        let partial_source =
            canonical_physical_source(&partial).expect("partial wiggle must be tolerated");
        assert!(
            partial_source.contains("s5:scale;n4028000000000000;1;1:"),
            "an absent wiggleGlobal must default to true: {partial_source}"
        );

        let global_off = rail_motion_document(json!([rail_motion_record(
            "rail",
            json!([rail_motion_channel_with_members(json!({ "wiggleGlobal": false }))])
        )]));
        let global_off_source =
            canonical_physical_source(&global_off).expect("partial wiggleGlobal must be tolerated");
        assert!(
            global_off_source.contains("s5:scale;n0000000000000000;0;1:"),
            "an absent wiggle must default to 0: {global_off_source}"
        );
    }

    // 261108-gh0: the non-default pair uses the same canonical encoders the TS
    // side uses: 12 -> n4028000000000000; and false -> 0;.
    #[test]
    fn canonical_rail_motions_emits_non_default_channel_wiggle_bytes() {
        let non_default = rail_motion_document(json!([rail_motion_record(
            "rail",
            json!([rail_motion_channel_with_members(json!({ "wiggle": 12, "wiggleGlobal": false }))])
        )]));
        let source =
            canonical_physical_source(&non_default).expect("non-default wiggle must encode");
        assert!(
            source.contains("s5:scale;n4028000000000000;0;1:"),
            "wiggle 12 / wiggleGlobal false must encode n4028000000000000;0; after the id: {source}"
        );

        let default = rail_motion_document(json!([rail_motion_record(
            "rail",
            json!([rail_motion_channel_with_members(json!({ "wiggle": 0, "wiggleGlobal": true }))])
        )]));
        let default_source = canonical_physical_source(&default).expect("defaults must encode");
        assert!(
            default_source.contains("s5:scale;n0000000000000000;1;1:"),
            "the default pair must encode n0000000000000000;1;: {default_source}"
        );
    }

    // 261108-gh0: PRESENT wrong types and out-of-domain numbers are rejected,
    // naming the record, the channel and the failing domain.
    #[test]
    fn canonical_rail_motions_rejects_present_invalid_channel_wiggle_members() {
        let cases: Vec<(&str, Value, &str)> = vec![
            ("negative wiggle", json!({ "wiggle": -1 }), "wiggle"),
            ("wiggle above limit", json!({ "wiggle": 1_000_001 }), "wiggle"),
            ("string wiggle", json!({ "wiggle": "12" }), "wiggle"),
            ("null wiggle", json!({ "wiggle": null }), "wiggle"),
            (
                "string wiggleGlobal",
                json!({ "wiggleGlobal": "true" }),
                "wiggleGlobal",
            ),
            ("numeric wiggleGlobal", json!({ "wiggleGlobal": 1 }), "wiggleGlobal"),
            ("null wiggleGlobal", json!({ "wiggleGlobal": null }), "wiggleGlobal"),
        ];
        for (label, members, domain) in cases {
            let document = rail_motion_document(json!([rail_motion_record(
                "rail",
                json!([rail_motion_channel_with_members(members)])
            )]));
            let error = canonical_physical_source(&document)
                .expect_err(&format!("{label} must fail closed"));
            assert!(
                error.contains(domain),
                "{label}: error must name {domain}: {error}"
            );
            assert!(
                error.contains("record rail"),
                "{label}: error must name the record: {error}"
            );
            assert!(
                error.contains("scale"),
                "{label}: error must name the channel: {error}"
            );
        }
    }

    // 261108-d5o: both new easing tokens pass the validator and encode through
    // the generic canonical_string path; a genuinely invalid token still fails.
    #[test]
    fn canonical_rail_motions_accepts_linear_and_stop_motion_tokens() {
        let document = rail_motion_document(json!([rail_motion_record(
            "rail",
            json!([{ "id": "scale", "wiggle": 0, "wiggleGlobal": true, "keys": [
                { "frame": 0, "value": 1, "easing": "linear", "wiggle": 0 },
                { "frame": 4, "value": 2, "easing": "stop-motion", "wiggle": 0 }
            ] }])
        )]));
        let source = canonical_physical_source(&document)
            .expect("both new easing tokens must be accepted");
        assert!(
            source.contains("s6:linear"),
            "linear must encode through canonical_string: {source}"
        );
        assert!(
            source.contains("s11:stop-motion"),
            "stop-motion must encode through canonical_string: {source}"
        );

        let rejected = rail_motion_document(json!([rail_motion_record(
            "rail",
            json!([{ "id": "scale", "wiggle": 0, "wiggleGlobal": true, "keys": [{ "frame": 0, "value": 1, "easing": "bounce", "wiggle": 0 }] }])
        )]));
        let error = canonical_physical_source(&rejected)
            .expect_err("an unknown easing token must fail closed");
        assert!(error.contains("easing"), "error must name easing: {error}");
    }

    #[test]
    fn canonical_rail_motions_canonicalizes_channel_order() {
        // The TypeScript writer canonicalizes channel order, so the Rust mirror
        // must sort channels into the fixed order instead of trusting input.
        let canonical = rail_motion_document(json!([scale_rotation_record("rail", true)]));
        let reversed = rail_motion_document(json!([scale_rotation_record("rail", false)]));
        let canonical_source =
            canonical_physical_source(&canonical).expect("canonical channel order");
        let reversed_source =
            canonical_physical_source(&reversed).expect("reversed channel order");
        assert_eq!(
            reversed_source, canonical_source,
            "channel input order must not change the canonical bytes"
        );
        let scale_at = canonical_source.find("s5:scale;").expect("scale term");
        let rotation_at = canonical_source.find("s8:rotation;").expect("rotation term");
        assert!(
            scale_at < rotation_at,
            "channels must emit in the fixed position-x, position-y, scale, rotation, opacity order"
        );
    }

    #[test]
    fn canonical_rail_motions_sorts_records_by_rail_id() {
        let forward = rail_motion_document(json!([
            scale_rotation_record("rail-a", true),
            scale_rotation_record("rail-b", true)
        ]));
        let backward = rail_motion_document(json!([
            scale_rotation_record("rail-b", true),
            scale_rotation_record("rail-a", true)
        ]));
        let forward_source = canonical_physical_source(&forward).expect("forward order");
        let backward_source = canonical_physical_source(&backward).expect("backward order");
        assert_eq!(
            backward_source, forward_source,
            "record input order must not change the canonical bytes"
        );
        let first_at = forward_source.find("s6:rail-a;").expect("rail-a term");
        let second_at = forward_source.find("s6:rail-b;").expect("rail-b term");
        assert!(first_at < second_at, "records must emit in ascending railId order");
    }

    #[test]
    fn canonical_rail_motions_rejects_each_malformed_case() {
        let duplicate_rail_id = json!([
            scale_rotation_record("rail", true),
            scale_rotation_record("rail", true)
        ]);
        let unknown_channel = json!([rail_motion_record(
            "rail",
            json!([{ "id": "bogus", "wiggle": 0, "wiggleGlobal": true, "keys": [{ "frame": 0, "value": 1, "easing": "ease", "wiggle": 0 }] }])
        )]);
        let empty_channel = json!([rail_motion_record(
            "rail",
            json!([{ "id": "scale", "wiggle": 0, "wiggleGlobal": true, "keys": [] }])
        )]);
        let non_ascending_frame = json!([rail_motion_record(
            "rail",
            json!([{ "id": "scale", "wiggle": 0, "wiggleGlobal": true, "keys": [
                { "frame": 4, "value": 1, "easing": "ease", "wiggle": 0 },
                { "frame": 2, "value": 1, "easing": "ease", "wiggle": 0 }
            ] }])
        )]);
        let invalid_easing = json!([rail_motion_record(
            "rail",
            json!([{ "id": "scale", "wiggle": 0, "wiggleGlobal": true, "keys": [{ "frame": 0, "value": 1, "easing": "bounce", "wiggle": 0 }] }])
        )]);
        let non_numeric_value = json!([rail_motion_record(
            "rail",
            json!([{ "id": "scale", "wiggle": 0, "wiggleGlobal": true, "keys": [{ "frame": 0, "value": "one", "easing": "ease", "wiggle": 0 }] }])
        )]);
        let invalid_wiggle = json!([rail_motion_record(
            "rail",
            json!([{ "id": "scale", "wiggle": 0, "wiggleGlobal": true, "keys": [{ "frame": 0, "value": 1, "easing": "ease", "wiggle": -1 }] }])
        )]);
        let ungrouped_position = json!([rail_motion_record(
            "rail",
            json!([{ "id": "position-x", "wiggle": 0, "wiggleGlobal": true, "keys": [{ "frame": 0, "value": 1, "easing": "ease", "wiggle": 0 }] }])
        )]);
        let mismatched_position_frames = json!([rail_motion_record(
            "rail",
            json!([
                { "id": "position-x", "wiggle": 0, "wiggleGlobal": true, "keys": [
                    { "frame": 0, "value": 1, "easing": "ease", "wiggle": 0 },
                    { "frame": 4, "value": 2, "easing": "ease", "wiggle": 0 }
                ] },
                { "id": "position-y", "wiggle": 0, "wiggleGlobal": true, "keys": [
                    { "frame": 0, "value": 1, "easing": "ease", "wiggle": 0 }
                ] }
            ])
        )]);
        let too_many_records: Vec<Value> = (0..513)
            .map(|index| {
                json!({
                    "railId": format!("rail-{index}"),
                    "anchorKeyId": "k1",
                    "channels": []
                })
            })
            .collect();
        let too_many_channels = json!([rail_motion_record(
            "rail",
            json!([
                { "id": "scale", "wiggle": 0, "wiggleGlobal": true, "keys": [] },
                { "id": "scale", "wiggle": 0, "wiggleGlobal": true, "keys": [] },
                { "id": "rotation", "wiggle": 0, "wiggleGlobal": true, "keys": [] },
                { "id": "opacity", "wiggle": 0, "wiggleGlobal": true, "keys": [] },
                { "id": "position-x", "wiggle": 0, "wiggleGlobal": true, "keys": [] },
                { "id": "position-y", "wiggle": 0, "wiggleGlobal": true, "keys": [] }
            ])
        )]);
        let too_many_keys: Vec<Value> = (0..4097)
            .map(|frame| json!({ "frame": frame, "value": 1, "easing": "ease", "wiggle": 0 }))
            .collect();
        let too_many_keys = json!([rail_motion_record(
            "rail",
            json!([{ "id": "scale", "wiggle": 0, "wiggleGlobal": true, "keys": too_many_keys }])
        )]);
        let unbounded_rail_id = json!([rail_motion_record(
            &"a".repeat(129),
            json!([{ "id": "scale", "wiggle": 0, "wiggleGlobal": true, "keys": [{ "frame": 0, "value": 1, "easing": "ease", "wiggle": 0 }] }])
        )]);

        let cases: Vec<(&str, Value, &str)> = vec![
            ("non-array collection", json!({ "railId": "rail" }), "railMotions"),
            ("duplicate railId", duplicate_rail_id, "duplicate railId"),
            ("unknown channel id", unknown_channel, "channel"),
            ("empty channel", empty_channel, "channel"),
            ("non-ascending frame", non_ascending_frame, "frame"),
            ("invalid easing", invalid_easing, "easing"),
            ("non-numeric value", non_numeric_value, "value"),
            ("negative wiggle", invalid_wiggle, "wiggle"),
            ("ungrouped Position", ungrouped_position, "position"),
            ("mismatched Position frames", mismatched_position_frames, "position"),
            ("too many records", json!(too_many_records), "railMotions"),
            ("too many channels", too_many_channels, "channels"),
            ("too many keys", too_many_keys, "keys"),
            ("unbounded railId", unbounded_rail_id, "railId"),
        ];

        for (label, rail_motions, fragment) in cases {
            let document = rail_motion_document(rail_motions);
            let error = canonical_physical_source(&document)
                .expect_err(&format!("{label} must fail closed"));
            assert!(
                error.contains(fragment),
                "{label}: error must name the field ({fragment}): {error}"
            );
        }
    }

    #[test]
    fn validate_source_accepts_paper_background_and_grain_scale() {
        // 261018-lqv: the TS schema accepted paper/* + grainScale but the Rust
        // durable-save validator still rejected them ("Invalid background mode").
        let source = json!({
            "projectName": "p", "layerId": "l", "layerName": "n",
            "sourceFrame": 0, "displayFrame": 0, "width": 100, "height": 100,
            "background": { "background": "paper/cold-press", "grainStrength": 0.35, "grainScale": 1.5 }
        });
        assert!(validate_source(Some(&source)).is_ok(), "paper/* + grainScale must be accepted");
    }

    #[test]
    fn validate_source_rejects_unknown_background_mode() {
        let source = json!({
            "projectName": "p", "layerId": "l", "layerName": "n",
            "sourceFrame": 0, "displayFrame": 0, "width": 100, "height": 100,
            "background": { "background": "bogus", "grainStrength": 0.5 }
        });
        assert!(validate_source(Some(&source)).is_err(), "unknown background mode must be rejected");
    }

    #[test]
    fn validate_source_rejects_out_of_range_grain_scale() {
        let source = json!({
            "projectName": "p", "layerId": "l", "layerName": "n",
            "sourceFrame": 0, "displayFrame": 0, "width": 100, "height": 100,
            "background": { "background": "white", "grainStrength": 0.5, "grainScale": 99.0 }
        });
        assert!(validate_source(Some(&source)).is_err(), "out-of-range grainScale must be rejected");
    }

    #[test]
    fn validate_source_accepts_paper_emboss_and_rejects_out_of_range() {
        // quick 261222-tgt: the optional paperEmboss (0..2) mirrors grainScale.
        let accepted = json!({
            "projectName": "p", "layerId": "l", "layerName": "n",
            "sourceFrame": 0, "displayFrame": 0, "width": 100, "height": 100,
            "background": { "background": "paper/cold-press", "grainStrength": 0.35, "paperEmboss": 1.5 }
        });
        assert!(validate_source(Some(&accepted)).is_ok(), "paperEmboss must be accepted");
        for bad in [-1.0, 2.5, 6.0] {
            let rejected = json!({
                "projectName": "p", "layerId": "l", "layerName": "n",
                "sourceFrame": 0, "displayFrame": 0, "width": 100, "height": 100,
                "background": { "background": "paper/cold-press", "grainStrength": 0.35, "paperEmboss": bad }
            });
            assert!(validate_source(Some(&rejected)).is_err(), "out-of-range paperEmboss must be rejected");
        }
    }

    // ---- 261018-odm: dual-engine aquarelle variant ----

    fn aquarelle_document(engine_id: &str) -> Value {
        json!({
            "kind": SCRIPT_KIND,
            "schemaVersion": SCRIPT_VERSION,
            "engineId": engine_id,
            "id": "123e4567-e89b-42d3-a456-426614174000",
            "name": "Wash",
            "createdAt": "2026-07-16T12:00:00.000Z",
            "updatedAt": "2026-07-16T12:00:00.000Z",
            "source": {
                "projectName": "p", "layerId": "l", "layerName": "n",
                "sourceFrame": 0, "displayFrame": 0, "width": 100, "height": 100,
                "background": { "background": "canvas2", "grainStrength": 0.5 }
            },
            "thumbnail": {
                "mimeType": "image/webp", "width": 1, "height": 1, "quality": 0.8,
                "dataUrl": "data:image/webp;base64,UklGRiQAAABXRUJQVlA4IBgAAAAwAQCdASoBAAEAAUAmJaQAA3AA/vz0AAA="
            },
            "brushPack": { "kind": SCRIPT_ENGINE_ID_AQUARELLE, "entries": [] },
            "strokes": [
                {
                    "pts": [{ "x": 0.25, "y": 0.75, "p": 0.8, "tx": 0, "ty": 0, "tw": 0, "tick": 0 }],
                    "ticks": 1, "cuisson": 0, "motion": null,
                    "brushId": SCRIPT_ENGINE_ID_AQUARELLE,
                    "toolOverrides": {}, "traceSeed": 1,
                    "recordedOrder": 10, "playFrame": null, "color": null,
                    "engine": {
                        "tool": "brush", "color": null,
                        "params": { "size": 12.0, "water": 50.0, "load": 50.0, "flow": 50.0, "bleed": 50.0, "dry": 50.0, "edge": 50.0, "granulation": 50.0 },
                        "brushId": "wc/round-medium", "timestamp": 10
                    }
                },
                {
                    "pts": [], "ticks": 0, "cuisson": 0, "motion": null,
                    "brushId": SCRIPT_ENGINE_ID_AQUARELLE,
                    "toolOverrides": {}, "traceSeed": 0,
                    "recordedOrder": 20, "playFrame": null, "color": null,
                    "engine": { "kind": "dry", "tick": 4, "recordedOrder": 20 }
                }
            ]
        })
    }

    #[test]
    fn validate_document_accepts_aquarelle_engine_and_dry_marker() {
        let document = aquarelle_document(SCRIPT_ENGINE_ID_AQUARELLE);
        assert!(
            validate_document(document, None).is_ok(),
            "aquarelle document with one stroke + one Dry marker must validate"
        );
    }

    #[test]
    fn validate_document_accepts_blender_and_watercolor_engine_tools() {
        // quick 261225-hvk: the guard accepts the payload AquarelleTool union —
        // a recorded blender stroke saves and reloads; watercolor, previously
        // missing from the guard, is reconciled here.
        for tool in ["blender", "watercolor"] {
            let mut document = aquarelle_document(SCRIPT_ENGINE_ID_AQUARELLE);
            document["strokes"][0]["engine"]["tool"] = json!(tool);
            assert!(
                validate_document(document, None).is_ok(),
                "the {tool} tool must validate on an aquarelle document"
            );
        }
    }

    #[test]
    fn validate_document_accepts_photo_print_engine_tool() {
        // quick 261228-obg: the photo-reveal stroke records engine.tool
        // "photoPrint" (the payload AquarelleTool union) — it must save and
        // reload instead of refusing with "Invalid stroke tool".
        let mut document = aquarelle_document(SCRIPT_ENGINE_ID_AQUARELLE);
        document["strokes"][0]["engine"]["tool"] = json!("photoPrint");
        assert!(
            validate_document(document, None).is_ok(),
            "the photoPrint tool must validate on an aquarelle document"
        );
    }

    /// quick 261217-s2u photo placement marker shape (empty-pt stroke,
    /// engine.kind "photo") as the TS serializer writes it.
    fn photo_marker_stroke() -> Value {
        json!({
            "pts": [], "ticks": 0, "cuisson": 0, "motion": null,
            "brushId": SCRIPT_ENGINE_ID_AQUARELLE,
            "toolOverrides": {}, "traceSeed": 0,
            "recordedOrder": 30, "playFrame": null, "color": null,
            "engine": {
                "kind": "photo", "tick": 9, "recordedOrder": 30,
                "photoId": 5, "playFrame": 2,
                "keyId": "460e4a68-5e93-4501-ab04-d9e96c77e1ee",
                "sourceRef": "1a707cb2-f962-46ad-9c74-ce7066cf2ba7",
                "transform": { "x": 0.0, "y": 0.0, "scaleX": 1.0, "scaleY": 1.0, "rotation": 0.0 },
                "opacity": 0.33, "projectWidth": 1080.0,
                "blendMode": "normal", "reliefDepth": 0.2,
                "hue": 0.0, "saturation": 0.1, "contrast": 0.1, "exposure": 0.0
            }
        })
    }

    #[test]
    fn validate_document_accepts_photo_marker() {
        // 2026-12-28 UAT fix: a Photo placement marker (quick 261217-s2u) saves
        // beside the strokes — it previously fell through to the primary
        // point-count error ("Primary stroke point count is outside the
        // supported range") and refused every script with a photo placement.
        let mut document = aquarelle_document(SCRIPT_ENGINE_ID_AQUARELLE);
        document["strokes"]
            .as_array_mut()
            .expect("strokes array")
            .push(photo_marker_stroke());
        assert!(
            validate_document(document, None).is_ok(),
            "a photo placement marker must validate beside the strokes"
        );
    }

    #[test]
    fn validate_document_rejects_malformed_photo_marker() {
        // Points on a photo marker refuse like a dry marker with points.
        let mut with_points = aquarelle_document(SCRIPT_ENGINE_ID_AQUARELLE);
        let mut marker = photo_marker_stroke();
        marker["pts"] = json!([{ "x": 0.25, "y": 0.75, "p": 0.8, "tx": 0, "ty": 0, "tw": 0, "tick": 0 }]);
        with_points["strokes"]
            .as_array_mut()
            .expect("strokes array")
            .push(marker);
        assert!(
            validate_document(with_points, None).is_err(),
            "a photo marker carrying points must refuse"
        );

        // A malformed photo engine slot refuses (opacity outside 0..1).
        let mut bad_opacity = aquarelle_document(SCRIPT_ENGINE_ID_AQUARELLE);
        let mut marker = photo_marker_stroke();
        marker["engine"]["opacity"] = json!(1.5);
        bad_opacity["strokes"]
            .as_array_mut()
            .expect("strokes array")
            .push(marker);
        assert!(
            validate_document(bad_opacity, None).is_err(),
            "a photo marker with opacity outside 0..1 must refuse"
        );
    }

    #[test]
    fn validate_document_refuses_removed_rail_pen_engine_tool() {
        // quick 261225-hvk clean break: the removed rail pen tool refuses.
        let mut document = aquarelle_document(SCRIPT_ENGINE_ID_AQUARELLE);
        document["strokes"][0]["engine"]["tool"] = json!("pen");
        assert!(
            validate_document(document, None).is_err(),
            "the removed rail pen tool must refuse on an aquarelle document"
        );
    }

    #[test]
    fn validate_document_rejects_third_engine_id() {
        let document = aquarelle_document("efx-krita");
        assert!(
            validate_document(document, None).is_err(),
            "a third engineId must be rejected"
        );
    }

    #[test]
    fn validate_document_rejects_engine1_tool_on_aquarelle_stroke() {
        let mut document = aquarelle_document(SCRIPT_ENGINE_ID_AQUARELLE);
        document["strokes"][0]["engine"]["tool"] = json!("paint");
        assert!(
            validate_document(document, None).is_err(),
            "an engine-1 tool id must refuse on an aquarelle document"
        );
    }

    #[test]
    fn validate_document_refuses_legacy_engine1_document() {
        // 261027-klx clean break: an engine-1 Brush document is REFUSED, never
        // migrated. The retired literal is refusal INPUT here only.
        let document = json!({
            "kind": SCRIPT_KIND,
            "schemaVersion": SCRIPT_VERSION,
            "engineId": "efx-physic-paint",
            "id": "123e4567-e89b-42d3-a456-426614174000",
            "name": "Preset",
            "createdAt": "2026-07-16T12:00:00.000Z",
            "updatedAt": "2026-07-16T12:00:00.000Z",
            "source": {
                "projectName": "p", "layerId": "l", "layerName": "n",
                "sourceFrame": 0, "displayFrame": 0, "width": 100, "height": 100,
                "background": { "background": "canvas2", "grainStrength": 0.5 }
            },
            "thumbnail": {
                "mimeType": "image/webp", "width": 1, "height": 1, "quality": 0.8,
                "dataUrl": "data:image/webp;base64,UklGRiQAAABXRUJQVlA4IBgAAAAwAQCdASoBAAEAAUAmJaQAA3AA/vz0AAA="
            },
            "brushPack": { "kind": "efx-physic-paint", "entries": [] },
            "strokes": [{
                "pts": [{ "x": 1.0, "y": 2.0, "p": 0.5, "tx": 0, "ty": 0, "tw": 0, "tick": 0 }],
                "ticks": 1, "cuisson": 0, "motion": null,
                "brushId": "efx-physic-paint",
                "toolOverrides": {}, "traceSeed": 1,
                "recordedOrder": 10, "playFrame": null, "color": null,
                "engine": {
                    "tool": "paint", "color": null,
                    "params": {
                        "size": 12.0, "opacity": 90.0, "pressure": 80.0,
                        "waterAmount": 70.0, "dryAmount": 60.0, "edgeDetail": 50.0,
                        "pickup": 40.0, "eraseStrength": 30.0, "antiAlias": 2
                    },
                    "timestamp": 10
                }
            }]
        });
        assert!(
            validate_document(document, None).is_err(),
            "a legacy engine-1 document must be refused"
        );
    }

    // ---- quick-261023-o3n: Save As / Duplicate carries the snapshot folders ----

    fn package_fixture(tag: &str) -> PathBuf {
        let root = std::env::temp_dir().join(format!(
            "efx-script-library-package-{tag}-{}",
            Uuid::new_v4()
        ));
        fs::create_dir_all(root.join("scripts")).expect("fixture scripts");
        root
    }

    #[test]
    fn save_as_copies_only_valid_snapshot_files_and_counts_them() {
        let source = package_fixture("source");
        let destination = package_fixture("destination");
        fs::create_dir_all(source.join("scripts/layer-1")).expect("layer folder");
        fs::write(
            source.join("scripts/layer-1/track-1-v1.snap"),
            b"snapshot-bytes",
        )
        .expect("valid snapshot");
        // Foreign names and versions are never carried.
        fs::write(source.join("scripts/layer-1/track-1-v2.snap"), b"newer").expect("newer");
        fs::write(source.join("scripts/layer-1/notes.txt"), b"notes").expect("foreign");
        fs::create_dir_all(source.join("scripts/bad layer")).expect("invalid layer folder");
        fs::write(source.join("scripts/bad layer/track-1-v1.snap"), b"x").expect("bad layer");
        fs::create_dir_all(source.join("scripts/.hidden")).expect("hidden layer folder");
        fs::write(source.join("scripts/.hidden/track-1-v1.snap"), b"x").expect("hidden layer");

        let result = migrate_saved_projects(&source, &destination).expect("migration");
        assert_eq!(result.snapshots_copied, 1);
        // The managed-script counters are untouched by the snapshot pass.
        assert_eq!(result.copied, 0);
        assert_eq!(result.deduplicated, 0);
        assert_eq!(result.remapped, 0);
        assert_eq!(result.skipped_invalid, 0);
        assert_eq!(
            fs::read(destination.join("scripts/layer-1/track-1-v1.snap")).expect("destination"),
            b"snapshot-bytes"
        );
        assert!(!destination.join("scripts/layer-1/track-1-v2.snap").exists());
        assert!(!destination.join("scripts/layer-1/notes.txt").exists());
        assert!(!destination.join("scripts/bad layer").exists());
        assert!(!destination.join("scripts/.hidden").exists());

        fs::remove_dir_all(source).expect("fixture cleanup");
        fs::remove_dir_all(destination).expect("fixture cleanup");
    }

    #[test]
    fn save_as_never_copies_symlinked_snapshot_entries() {
        let source = package_fixture("symlink-source");
        let destination = package_fixture("symlink-destination");
        fs::create_dir_all(source.join("scripts/layer-1")).expect("layer folder");
        let target = source.join("outside.snap");
        fs::write(&target, b"outside").expect("outside file");
        #[cfg(unix)]
        std::os::unix::fs::symlink(&target, source.join("scripts/layer-1/track-1-v1.snap"))
            .expect("symlink");

        let result = migrate_saved_projects(&source, &destination).expect("migration");
        assert_eq!(result.snapshots_copied, 0);
        assert!(!destination.join("scripts/layer-1/track-1-v1.snap").exists());

        fs::remove_dir_all(source).expect("fixture cleanup");
        fs::remove_dir_all(destination).expect("fixture cleanup");
    }

    #[test]
    fn save_as_aborts_when_a_snapshot_cannot_be_read() {
        let source = package_fixture("oversized-source");
        let destination = package_fixture("oversized-destination");
        fs::create_dir_all(source.join("scripts/layer-1")).expect("layer folder");
        let oversized = File::create(source.join("scripts/layer-1/track-1-v1.snap"))
            .expect("oversized snapshot");
        oversized
            .set_len(crate::services::studio_script_snapshot::STUDIO_SCRIPT_SNAPSHOT_MAX_BYTES + 1)
            .expect("set length");
        drop(oversized);

        // Loud on purpose: the Save As transaction rolls the destination back.
        assert!(migrate_saved_projects(&source, &destination).is_err());
        assert!(!destination.join("scripts/layer-1/track-1-v1.snap").exists());

        fs::remove_dir_all(source).expect("fixture cleanup");
        fs::remove_dir_all(destination).expect("fixture cleanup");
    }
}
