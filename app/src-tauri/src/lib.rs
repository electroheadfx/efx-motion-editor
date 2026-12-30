mod commands;
mod display_sleep;
mod models;
mod services;
mod window_occlusion;

pub use commands::efx_paint_media as efx_paint_media_command;
pub use commands::physic_paint_cache as physic_paint_cache_command;
pub use models::project::MceProject;
pub use services::efx_paint_media;
pub use services::physic_paint_cache;
pub use services::project_io;

#[doc(hidden)]
pub mod script_library_test_support;

use commands::brush_library;
use commands::brush_responses;
use commands::config;
use commands::debug_capture;
use commands::decal_conversion;
use commands::efx_paint_media as efx_paint_media_commands;
use commands::export;
use commands::frame_codec as frame_codec_commands;
use commands::image;
use commands::physic_paint_cache as physic_paint_cache_commands;
use commands::project;
use commands::script_library;
use commands::studio_script_snapshot as studio_script_snapshot_commands;
use percent_encoding::percent_decode_str;
use serde_json::Value;
use std::sync::atomic::Ordering;
use std::sync::Mutex;
use tauri::menu::{MenuBuilder, MenuItem, SubmenuBuilder};
use tauri::Emitter;

#[derive(Clone, serde::Deserialize, serde::Serialize)]
struct PhysicsPaintRenderedFrame {
    #[serde(rename = "frameIndex")]
    frame_index: u32,
    #[serde(rename = "appFrame")]
    app_frame: u32,
    #[serde(rename = "dataUrl")]
    data_url: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    width: Option<u32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    height: Option<u32>,
}

#[derive(Clone, serde::Deserialize, serde::Serialize)]
struct PhysicsPaintRotoCacheFrame {
    #[serde(flatten)]
    rendered: PhysicsPaintRenderedFrame,
    source: String,
    #[serde(rename = "nearestRealKeyFrame", skip_serializing_if = "Option::is_none")]
    nearest_real_key_frame: Option<u32>,
    #[serde(rename = "sourceFrame", skip_serializing_if = "Option::is_none")]
    source_frame: Option<u32>,
    #[serde(rename = "displayFrame", skip_serializing_if = "Option::is_none")]
    display_frame: Option<u32>,
    #[serde(rename = "fromSourceFrame", skip_serializing_if = "Option::is_none")]
    from_source_frame: Option<u32>,
    #[serde(rename = "toSourceFrame", skip_serializing_if = "Option::is_none")]
    to_source_frame: Option<u32>,
    #[serde(rename = "interpolationT", skip_serializing_if = "Option::is_none")]
    interpolation_t: Option<f64>,
    #[serde(rename = "backgroundOnly", skip_serializing_if = "Option::is_none")]
    background_only: Option<bool>,
    #[serde(rename = "onionDataUrl", skip_serializing_if = "Option::is_none")]
    onion_data_url: Option<String>,
}

#[derive(Clone, serde::Deserialize, serde::Serialize)]
struct PhysicsPaintRotoPlaybackSettings {
    #[serde(rename = "loop")]
    r#loop: bool,
    fps: f64,
}

#[derive(Clone, serde::Deserialize, serde::Serialize)]
struct PhysicPaintDocumentAudioClipRef {
    // Two-identity law (261008-ig1): clipId is the PLACED clip's own id —
    // never the shared sourceId of the imported file.
    #[serde(rename = "clipId")]
    clip_id: String,
    #[serde(rename = "assetUrl")]
    asset_url: String,
}

// dup-clip-plays-audios-0 (261008-ig1 D-01 follow-up): the documentAudio
// transport now carries EVERY placed clip under one revision — typed (not an
// opaque Value) so a member the struct does not declare fails the round-trip
// gate instead of silently vanishing on the native launch path.
#[derive(Clone, serde::Deserialize, serde::Serialize)]
struct PhysicsPaintDocumentAudioSection {
    revision: u64,
    clips: Vec<PhysicPaintDocumentAudioClipRef>,
}

#[derive(Clone, serde::Deserialize, serde::Serialize)]
struct PhysicsPaintLaunchContext {
    #[serde(rename = "operationId")]
    operation_id: String,
    #[serde(rename = "layerId")]
    layer_id: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    project: Option<PhysicsPaintProjectContext>,
    #[serde(rename = "layerName", skip_serializing_if = "Option::is_none")]
    layer_name: Option<String>,
    #[serde(rename = "workflowLabel", skip_serializing_if = "Option::is_none")]
    workflow_label: Option<String>,
    #[serde(rename = "startFrame")]
    start_frame: u32,
    #[serde(skip_serializing_if = "Option::is_none")]
    width: Option<u32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    height: Option<u32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    fps: Option<f64>,
    #[serde(rename = "document", skip_serializing_if = "Option::is_none")]
    document: Option<Value>,
    #[serde(rename = "rotoPhysical", skip_serializing_if = "Option::is_none")]
    roto_background: Option<Value>,
    #[serde(rename = "rotoPlayback", skip_serializing_if = "Option::is_none")]
    roto_playback: Option<PhysicsPaintRotoPlaybackSettings>,
    #[serde(rename = "cachedRotoFrames", default, skip_serializing_if = "Vec::is_empty")]
    cached_roto_frames: Vec<PhysicsPaintRotoCacheFrame>,
    #[serde(rename = "rotoInterpolationSettings", skip_serializing_if = "Option::is_none")]
    roto_interpolation_settings: Option<Value>,
    #[serde(rename = "audioPreview", skip_serializing_if = "Option::is_none")]
    audio_preview: Option<Value>,
    // 52.5 (UAT round 6): the closed documentAudio section. Without this
    // field serde DROPPED the member on the native path, so a reopened
    // project's clips reached the child with no section — the monitor never
    // ran prepareClip and the clip leg stayed silent while the band still
    // drew (peaks use a separate path). Typed since dup-clip-plays-audios-0:
    // a dropped/un-declared member now fails deserialization instead of
    // silently passing through as an opaque Value.
    #[serde(rename = "documentAudio", skip_serializing_if = "Option::is_none")]
    document_audio: Option<PhysicsPaintDocumentAudioSection>,
}

#[derive(Clone, serde::Deserialize, serde::Serialize)]
struct PhysicsPaintProjectContext {
    name: String,
    saved: bool,
    #[serde(rename = "contextId")]
    context_id: String,
    // quick-261023-l35: the DURABLE package identity. Declared here or serde
    // silently drops the member on the native launch path (the struct has no
    // `deny_unknown_fields`) and the Studio's snapshot cache loses its key.
    #[serde(rename = "projectId", default, skip_serializing_if = "Option::is_none")]
    project_id: Option<String>,
    // quick 261230-gft follow-up 3: the OPAQUE script-library capability must
    // survive the native launch path. Undeclared members are silently dropped
    // by serde (the struct has no `deny_unknown_fields`), which starved the
    // Studio realm's script-recovery gate of `project.scriptLibraryAuthority`
    // — the boot scan ran without recovery ("Action transaction recovery
    // required before ordinary scan"). Same defect family as projectId above.
    #[serde(rename = "scriptLibraryAuthority", default, skip_serializing_if = "Option::is_none")]
    script_library_authority: Option<String>,
}

struct PhysicsPaintLaunchState(Mutex<Option<PhysicsPaintLaunchContext>>);

/// Display-sleep assertion held while the physics-paint window is open (see
/// display_sleep.rs). Dropped when the window is destroyed.
struct DisplaySleepGuardState(Mutex<Option<display_sleep::DisplaySleepGuard>>);

/// Cold-start buffer for macOS open-document URLs (52.2-11, D-03).
///
/// LaunchServices can deliver `RunEvent::Opened` BEFORE the main webview has
/// installed its `opened` listener, and the event is not replayed, so a
/// double-clicked package would be lost. URLs that arrive before the frontend
/// says it is ready are buffered here and drained exactly once by the
/// `opened_urls` command; `ready` flips on that drain, so every later event is
/// emitted live instead. A URL is therefore never buffered and emitted for the
/// same delivery, and the frontend queue dedupes even if it were.
#[derive(Default)]
struct OpenedUrlsState {
    buffered: Mutex<Vec<String>>,
    ready: std::sync::atomic::AtomicBool,
}

#[derive(serde::Serialize)]
struct PhysicsPaintWindowLaunchResult {
    label: String,
    #[serde(rename = "visibleBefore")]
    visible_before: bool,
    #[serde(rename = "minimizedBefore")]
    minimized_before: bool,
    visible: bool,
    minimized: bool,
    #[serde(rename = "displaySleepAsserted")]
    display_sleep_asserted: bool,
}

/// quick-260923-i17 mirror law: the Studio window takes the main window's
/// geometry (outer origin + inner size) read fresh at every open — never
/// persisted, never re-centred. Negative x/y (multi-monitor) pass through.
#[derive(serde::Deserialize)]
struct StudioWindowBounds {
    x: f64,
    y: f64,
    width: f64,
    height: f64,
}

#[tauri::command]
async fn get_physics_paint_launch_context(state: tauri::State<'_, PhysicsPaintLaunchState>) -> Result<Option<PhysicsPaintLaunchContext>, String> {
    state.0.lock()
        .map(|context| context.clone())
        .map_err(|error| format!("Could not read physics paint launch context: {error}"))
}

#[tauri::command]
async fn open_physics_paint_window(app: tauri::AppHandle, state: tauri::State<'_, PhysicsPaintLaunchState>, context: PhysicsPaintLaunchContext, bounds: StudioWindowBounds) -> Result<PhysicsPaintWindowLaunchResult, String> {
    use tauri::{Emitter, Manager};

    let label = "efx-physic-paint";
    println!(
        "[physics-paint] launch requested label={} layer={} frame={}",
        label, context.layer_id, context.start_frame
    );

    {
        let mut launch_context = state.0.lock().map_err(|error| format!("Could not store physics paint launch context: {error}"))?;
        *launch_context = Some(context.clone());
    }

    let url = physics_paint_url(&context);
    let window = if let Some(window) = app.get_webview_window(label) {
        // 47-01 UAT round 8: a crashed/dead webview stays black forever when
        // the window is reused without a reload — the URL is only applied at
        // BUILD time, so the dead content never recovers. Navigate the reused
        // window to the fresh launch URL: a dead webview recovers on reopen
        // (the child re-boots from the URL + stored state) and a live one
        // simply re-launches the same way it would after a fresh open.
        let absolute_url = window.url().ok().and_then(|current| current.join(&url).ok());
        match absolute_url {
            Some(target) => {
                if let Err(error) = window.navigate(target) {
                    println!("[physics-paint] reused window navigate failed: {error}");
                }
            }
            None => println!("[physics-paint] reused window URL resolution failed"),
        }
        window
    } else {
        // quick-260923-i17: the builder takes LOGICAL pixels while `bounds`
        // are physical — divide by the main window's own scale factor (the
        // Studio mirrors onto that same screen, so same scale). The exact
        // physical geometry is re-applied post-show below on BOTH arms.
        let mirror_scale = app
            .get_webview_window("main")
            .and_then(|main| main.scale_factor().ok())
            .unwrap_or(1.0);
        let window = tauri::WebviewWindowBuilder::new(&app, label, tauri::WebviewUrl::App(url.into()))
            // Title carries the build's commit hash (see build.rs): UAT must be
            // able to prove which build ran a crashing session.
            .title(format!("EFX Physics Paint [{}]", env!("GIT_SHA")))
            // quick-260923-i17: fresh-create arm places the Studio exactly on
            // the main window's geometry (mirror law — no centred placement).
            .position(bounds.x / mirror_scale, bounds.y / mirror_scale)
            .inner_size(bounds.width / mirror_scale, bounds.height / mirror_scale)
            .min_inner_size(960.0, 640.0)
            .resizable(true)
            .visible(true)
            .focused(true)
            // 47-05: never suspend the paint webview when its window is
            // occluded/backgrounded (WKInactiveSchedulingPolicy::None). A
            // backgrounded WKWebView stops rAF and, after minutes, loses its
            // composited surface — the black-window crash: web process alive,
            // no crash report, display awake, every session crashed while the
            // user was elsewhere (typing in another app or display asleep).
            .background_throttling(tauri::utils::config::BackgroundThrottlingPolicy::Disabled)
            .build()
            .map_err(|error| format!("Could not create physics paint window: {error}"))?;
        // Release the display-sleep assertion and stop the occlusion monitor
        // when the paint window is destroyed; registered once per created
        // window (reused windows keep the handler from their creation).
        let app_handle = app.clone();
        window.on_window_event(move |event| {
            if matches!(event, tauri::WindowEvent::Destroyed) {
                // 52.1: the main Preview holds its canvas while a paint child
                // is open (see physicPaintLaunchActive); a manual child close
                // (no apply) must release that gate so the main re-renders.
                let _ = app_handle.emit("physic-paint:window-closed", ());
                // Single-window model: restore the main editor window when the
                // Studio closes (manual close or apply-with-close).
                if let Some(main_window) = app_handle.get_webview_window("main") {
                    let _ = main_window.show();
                    let _ = main_window.set_focus();
                }
                if let Some(state) = app_handle.try_state::<DisplaySleepGuardState>() {
                    if let Ok(mut held) = state.0.lock() {
                        *held = None;
                    }
                }
                if let Some(state) = app_handle.try_state::<window_occlusion::OcclusionStopFlag>() {
                    state.0.store(true, std::sync::atomic::Ordering::Relaxed);
                }
            }
        });
        // 47-05: reload the window hidden after 5 min of continuous occlusion
        // — the WebKit GPU process drops the page's connection ~7 min after
        // the window goes occluded (black window on return); the reload
        // resets the connection and is invisible while the window is covered.
        window_occlusion::start(window.clone(), &app);
        window
    };

    let visible_before = window.is_visible().map_err(|error| format!("Could not inspect physics paint window visibility: {error}"))?;
    let minimized_before = window.is_minimized().map_err(|error| format!("Could not inspect physics paint window minimized state: {error}"))?;
    println!(
        "[physics-paint] window ready label={} visible_before={} minimized_before={}",
        label, visible_before, minimized_before
    );

    if minimized_before {
        window.unminimize().map_err(|error| format!("Could not unminimize physics paint window: {error}"))?;
    }
    window.show().map_err(|error| format!("Could not show physics paint window: {error}"))?;
    // quick-260923-i17 mirror law: apply the main window's fresh bounds after
    // show — this post-show application is what mirrors the REUSE arm (the
    // builder above only covers fresh creation). No centred placement anywhere.
    window.set_position(tauri::PhysicalPosition::new(bounds.x, bounds.y)).map_err(|error| format!("Could not position physics paint window: {error}"))?;
    window.set_size(tauri::PhysicalSize::new(bounds.width, bounds.height)).map_err(|error| format!("Could not size physics paint window: {error}"))?;
    window.set_focus().map_err(|error| format!("Could not focus physics paint window: {error}"))?;
    // Single-window model: the Studio owns the layer session while open — hide
    // the main editor window so the two never present simultaneously. The main
    // window is restored on the Studio's Destroyed event below.
    if let Some(main_window) = app.get_webview_window("main") {
        main_window.hide().map_err(|error| format!("Could not hide main window: {error}"))?;
    }
    window.emit("physic-paint:launch", &context).map_err(|error| format!("Could not send physics paint launch context: {error}"))?;

    let visible = window.is_visible().map_err(|error| format!("Could not verify physics paint window visibility: {error}"))?;
    let minimized = window.is_minimized().map_err(|error| format!("Could not verify physics paint window minimized state: {error}"))?;
    println!(
        "[physics-paint] launch completed label={} visible={} minimized={}",
        label, visible, minimized
    );
    if !visible || minimized {
        return Err(format!("Physics paint window was opened but is not visible (visible={visible}, minimized={minimized})"));
    }

    // 47-05: holds a display-sleep assertion while the paint window is open.
    // The black-window class follows macOS display sleep (displaysleep 10 min,
    // web process alive, zero crash reports): on wake the WKWebView has lost
    // its composited surface. Preventing display sleep for the lifetime of the
    // paint window — the same mechanism as `caffeinate -d` — removes the
    // trigger; the watchdog reload stays as the recovery net. The asserted
    // state is surfaced to the frontend so a session proves the guard held.
    let display_sleep_asserted = match display_sleep::DisplaySleepGuard::acquire(
        "EFX Physics Paint: display sleep disabled while painting",
    ) {
        Some(guard) => match app.state::<DisplaySleepGuardState>().0.lock() {
            Ok(mut held) => {
                *held = Some(guard);
                true
            }
            Err(_) => false,
        },
        None => false,
    };

    Ok(PhysicsPaintWindowLaunchResult {
        label: label.to_string(),
        visible_before,
        minimized_before,
        visible,
        minimized,
        display_sleep_asserted,
    })
}

fn physics_paint_url(context: &PhysicsPaintLaunchContext) -> String {
    let mut url = format!(
        "/physics-paint?operationId={}&layerId={}&startFrame={}",
        percent_encoding::utf8_percent_encode(&context.operation_id, percent_encoding::NON_ALPHANUMERIC),
        percent_encoding::utf8_percent_encode(&context.layer_id, percent_encoding::NON_ALPHANUMERIC),
        context.start_frame,
    );
    if let Some(project) = &context.project {
        url.push_str("&projectName=");
        url.push_str(&percent_encoding::utf8_percent_encode(&project.name, percent_encoding::NON_ALPHANUMERIC).to_string());
        url.push_str("&projectSaved=");
        url.push_str(if project.saved { "true" } else { "false" });
        url.push_str("&projectContextId=");
        url.push_str(&percent_encoding::utf8_percent_encode(&project.context_id, percent_encoding::NON_ALPHANUMERIC).to_string());
    }
    if let Some(layer_name) = &context.layer_name {
        url.push_str("&layerName=");
        url.push_str(&percent_encoding::utf8_percent_encode(layer_name, percent_encoding::NON_ALPHANUMERIC).to_string());
    }
    if let Some(workflow_label) = &context.workflow_label {
        url.push_str("&workflowLabel=");
        url.push_str(&percent_encoding::utf8_percent_encode(workflow_label, percent_encoding::NON_ALPHANUMERIC).to_string());
    }
    if let Some(width) = context.width {
        url.push_str("&width=");
        url.push_str(&width.to_string());
    }
    if let Some(height) = context.height {
        url.push_str("&height=");
        url.push_str(&height.to_string());
    }
    if let Some(fps) = context.fps {
        url.push_str("&fps=");
        url.push_str(&fps.to_string());
    }
    url
}

#[cfg(target_os = "macos")]
use services::tablet;

/// WR-07: pure byte-range resolution for the efxasset video Range branch.
/// No IO, no Response building — the handler maps `Unsatisfiable` to a 416
/// (`Content-Range: bytes */{file_size}`) and `Satisfied` to a bounded 206
/// read of exactly `end - start + 1` bytes, computed only after validation.
enum ByteRangeResolution {
    Satisfied { start: u64, end: u64 },
    Unsatisfiable,
}

/// Parse a single `bytes=` Range spec against a known file size. Malformed
/// specs, inverted ranges, and starts at/past the file end are all
/// Unsatisfiable; oversized valid ends clamp to `file_size - 1`; the suffix
/// form (`bytes=-K`) resolves with saturating arithmetic. `end - start + 1`
/// is never computed here — the caller computes it only on `Satisfied`.
fn resolve_byte_range(range_header: Option<&str>, file_size: u64) -> ByteRangeResolution {
    let Some(header) = range_header else {
        return ByteRangeResolution::Unsatisfiable;
    };
    let Some(spec) = header.strip_prefix("bytes=") else {
        return ByteRangeResolution::Unsatisfiable;
    };
    // Single range only — multi-range sets are rejected outright.
    if spec.contains(',') {
        return ByteRangeResolution::Unsatisfiable;
    }
    let Some((start_part, end_part)) = spec.split_once('-') else {
        return ByteRangeResolution::Unsatisfiable;
    };
    if start_part.is_empty() {
        // Suffix form: last K bytes (K must be a positive integer).
        let Ok(suffix_len) = end_part.parse::<u64>() else {
            return ByteRangeResolution::Unsatisfiable;
        };
        if suffix_len == 0 {
            return ByteRangeResolution::Unsatisfiable;
        }
        let length = suffix_len.min(file_size);
        let start = file_size - length;
        if start >= file_size {
            return ByteRangeResolution::Unsatisfiable;
        }
        return ByteRangeResolution::Satisfied { start, end: file_size - 1 };
    }
    let Ok(start) = start_part.parse::<u64>() else {
        return ByteRangeResolution::Unsatisfiable;
    };
    // Validate start BEFORE any end arithmetic so file_size - 1 never
    // underflows (file_size > start >= 0 implies file_size >= 1).
    if start >= file_size {
        return ByteRangeResolution::Unsatisfiable;
    }
    let end = if end_part.is_empty() {
        file_size - 1
    } else {
        let Ok(explicit_end) = end_part.parse::<u64>() else {
            return ByteRangeResolution::Unsatisfiable;
        };
        explicit_end.min(file_size - 1)
    };
    if end < start {
        return ByteRangeResolution::Unsatisfiable;
    }
    ByteRangeResolution::Satisfied { start, end }
}

/// WR-08: single shared extension→MIME source for the efxasset protocol.
/// Both the allowlist (unknown extension → request rejected) and the
/// Content-Type mapping read this table, so they can never drift apart.
/// Unknown or extensionless paths return None. The audio set mirrors the
/// audio import filter (wav/mp3/aac/flac/m4a/aif/aiff); audio files
/// previously fell through to application/octet-stream.
fn mime_for_efxasset_path(path: &str) -> Option<&'static str> {
    let ext = std::path::Path::new(path).extension()?.to_str()?.to_lowercase();
    match ext.as_str() {
        "jpg" | "jpeg" => Some("image/jpeg"),
        "png" => Some("image/png"),
        "tiff" | "tif" => Some("image/tiff"),
        "heic" | "heif" => Some("image/heic"),
        "webp" => Some("image/webp"),
        "mp4" | "m4v" => Some("video/mp4"),
        "mov" => Some("video/quicktime"),
        "webm" => Some("video/webm"),
        "avi" => Some("video/x-msvideo"),
        "wav" => Some("audio/wav"),
        "mp3" => Some("audio/mpeg"),
        "aac" => Some("audio/aac"),
        "flac" => Some("audio/flac"),
        "m4a" => Some("audio/mp4"),
        "aif" | "aiff" => Some("audio/aiff"),
        _ => None,
    }
}

/// WR-08 rejection kinds for efxasset path scoping. NotFound maps to 404;
/// every other kind maps to 403 with an empty body.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
enum EfxassetRejection {
    NotFound,
    NotRegularFile,
    UnsupportedExtension,
    OutOfScope,
}

/// WR-08: canonicalize the percent-decoded request path (resolving symlinks
/// BEFORE any scope comparison), require a regular file with a supported
/// media extension, and require path-component membership under at least one
/// canonical allowed root (Path::starts_with — never string prefix matching).
fn resolve_efxasset_path(
    decoded_path: &str,
    allowed_roots: &[std::path::PathBuf],
) -> Result<std::path::PathBuf, EfxassetRejection> {
    let canonical = std::fs::canonicalize(decoded_path).map_err(|_| EfxassetRejection::NotFound)?;
    let metadata = canonical.metadata().map_err(|_| EfxassetRejection::NotFound)?;
    if !metadata.is_file() {
        return Err(EfxassetRejection::NotRegularFile);
    }
    if mime_for_efxasset_path(&canonical.to_string_lossy()).is_none() {
        return Err(EfxassetRejection::UnsupportedExtension);
    }
    if !allowed_roots.iter().any(|root| canonical.starts_with(root)) {
        return Err(EfxassetRejection::OutOfScope);
    }
    Ok(canonical)
}

/// WR-08: allowed roots for the efxasset protocol, mirroring the
/// assetProtocol.scope entries in tauri.conf.json ($APPDATA, $RESOURCE,
/// $HOME, /Volumes, /tmp, /private). Each root is canonicalized (macOS
/// symlinks /tmp → /private/tmp); roots that fail to canonicalize (absent
/// dirs) are silently dropped.
fn efxasset_allowed_roots(app: &tauri::AppHandle) -> Vec<std::path::PathBuf> {
    use tauri::Manager;
    let mut roots: Vec<std::path::PathBuf> = Vec::new();
    if let Ok(dir) = app.path().app_data_dir() {
        roots.push(dir);
    }
    if let Ok(dir) = app.path().resource_dir() {
        roots.push(dir);
    }
    if let Ok(dir) = app.path().home_dir() {
        roots.push(dir);
    }
    roots.push(std::path::PathBuf::from("/Volumes"));
    roots.push(std::path::PathBuf::from("/tmp"));
    roots.push(std::path::PathBuf::from("/private"));
    roots
        .into_iter()
        .filter_map(|root| std::fs::canonicalize(root).ok())
        .collect()
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
/// 52.2-11 (D-03): the cold-start half of the open-document handshake —
/// return and clear the buffered URLs, and switch the native side to live
/// `opened` emission for the rest of the run.
#[tauri::command]
async fn opened_urls(state: tauri::State<'_, OpenedUrlsState>) -> Result<Vec<String>, String> {
    state.ready.store(true, Ordering::SeqCst);
    let mut buffered = state
        .buffered
        .lock()
        .map_err(|error| format!("Could not read the opened-URL buffer: {error}"))?;
    Ok(std::mem::take(&mut *buffered))
}

/// Deliver one `RunEvent` to the URL buffer/emitter (52.2-11, D-03).
///
/// `RunEvent::Opened` exists only on macOS/iOS/Android, so the non-Apple arm is
/// a no-op that keeps the Windows/Linux build warning-free.
#[cfg(any(target_os = "macos", target_os = "ios", target_os = "android"))]
fn handle_run_event(app_handle: &tauri::AppHandle, event: &tauri::RunEvent) {
    use tauri::Manager;

    if let tauri::RunEvent::Opened { urls } = event {
        let Some(state) = app_handle.try_state::<OpenedUrlsState>() else {
            return;
        };
        let paths: Vec<String> = urls.iter().map(|url| url.to_string()).collect();
        if state.ready.load(Ordering::SeqCst) {
            if let Err(error) = app_handle.emit("opened", paths) {
                println!("[52.2-11] opened-URL emit failed: {error}");
            }
        } else if let Ok(mut buffered) = state.buffered.lock() {
            buffered.extend(paths);
        } else {
            println!("[52.2-11] opened-URL buffer poisoned; delivery dropped");
        }
    }
}

#[cfg(not(any(target_os = "macos", target_os = "ios", target_os = "android")))]
fn handle_run_event(_app_handle: &tauri::AppHandle, _event: &tauri::RunEvent) {}

pub fn run() {
    tauri::Builder::default()
        .manage(PhysicsPaintLaunchState(Mutex::new(None)))
        .manage(DisplaySleepGuardState(Mutex::new(None)))
        .manage(OpenedUrlsState::default())
        .manage(window_occlusion::OcclusionStopFlag::default())
        .manage(services::script_library::ScriptLibraryState::default())
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_store::Builder::default().build())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_notification::init())
        .setup(|app| {
            // Build a custom menu that replaces the default macOS menu.
            // The default menu includes Edit > Undo (Cmd+Z) and Edit > Redo (Cmd+Shift+Z)
            // as native accelerators that intercept keydown events at the Cocoa layer
            // before they reach the WKWebView, preventing JS shortcuts from firing.

            // App submenu (standard macOS app menu)
            let app_submenu = SubmenuBuilder::new(app, &app.package_info().name)
                .about(None)
                .separator()
                .services()
                .separator()
                .hide()
                .hide_others()
                .show_all()
                .separator()
                .quit()
                .build()?;

            // Edit submenu with custom Undo/Redo that emit events to frontend
            // instead of using native Cocoa undo system.
            // Use MenuItem::with_id for Undo/Redo so we can intercept them via on_menu_event.
            // Use PredefinedMenuItem for Cut/Copy/Paste/Select All since those native
            // operations work correctly in the webview.
            let undo_item =
                MenuItem::with_id(app, "undo", "Undo", true, Some("CmdOrCtrl+Z"))?;
            let redo_item =
                MenuItem::with_id(app, "redo", "Redo", true, Some("CmdOrCtrl+Shift+Z"))?;

            // File submenu with project operations that emit events to frontend.
            // These menu items use native accelerators (CmdOrCtrl+N/O/S/W) which
            // intercept keydown at the Cocoa layer before reaching the webview.
            // The corresponding tinykeys bindings are removed from shortcuts.ts
            // since these menu accelerators handle them instead.
            let new_project_item =
                MenuItem::with_id(app, "new-project", "New Project", true, Some("CmdOrCtrl+N"))?;
            let open_project_item = MenuItem::with_id(
                app,
                "open-project",
                "Open Project...",
                true,
                Some("CmdOrCtrl+O"),
            )?;
            let save_project_item =
                MenuItem::with_id(app, "save-project", "Save", true, Some("CmdOrCtrl+S"))?;
            let export_item = MenuItem::with_id(
                app,
                "export",
                "Export...",
                true,
                Some("CmdOrCtrl+Shift+E"),
            )?;
            let close_project_item = MenuItem::with_id(
                app,
                "close-project",
                "Close Project",
                true,
                None::<&str>,
            )?;

            let file_submenu = SubmenuBuilder::new(app, "File")
                .item(&new_project_item)
                .item(&open_project_item)
                .separator()
                .item(&save_project_item)
                .separator()
                .item(&export_item)
                .separator()
                .item(&close_project_item)
                .build()?;

            let edit_submenu = SubmenuBuilder::new(app, "Edit")
                .item(&undo_item)
                .item(&redo_item)
                .separator()
                .cut()
                .copy()
                .paste()
                .select_all()
                .build()?;

            // View submenu with zoom items. Zoom in/out use bare = / - keys
            // (handled by tinykeys in JS), so no native accelerator is set.
            // The menu items remain for discoverability via the View menu.
            let zoom_in_item =
                MenuItem::with_id(app, "zoom-in", "Zoom In (+/=)", true, None::<&str>)?;
            let zoom_out_item =
                MenuItem::with_id(app, "zoom-out", "Zoom Out (-)", true, None::<&str>)?;
            let fit_to_window_item = MenuItem::with_id(
                app,
                "fit-to-window",
                "Fit to Window",
                true,
                Some("CmdOrCtrl+0"),
            )?;

            let view_submenu = SubmenuBuilder::new(app, "View")
                .item(&zoom_in_item)
                .item(&zoom_out_item)
                .separator()
                .item(&fit_to_window_item)
                .build()?;

            let menu = MenuBuilder::new(app)
                .item(&app_submenu)
                .item(&file_submenu)
                .item(&edit_submenu)
                .item(&view_submenu)
                .build()?;

            app.set_menu(menu)?;

            // Wire menu events: emit undo/redo to frontend instead of native handling
            let handle = app.handle().clone();
            app.on_menu_event(move |_app_handle, event| {
                if event.id() == "new-project" {
                    handle.emit("menu:new-project", ()).ok();
                } else if event.id() == "open-project" {
                    handle.emit("menu:open-project", ()).ok();
                } else if event.id() == "save-project" {
                    handle.emit("menu:save-project", ()).ok();
                } else if event.id() == "close-project" {
                    handle.emit("menu:close-project", ()).ok();
                } else if event.id() == "export" {
                    handle.emit("menu:export", ()).ok();
                } else if event.id() == "undo" {
                    handle.emit("menu:undo", ()).ok();
                } else if event.id() == "redo" {
                    handle.emit("menu:redo", ()).ok();
                } else if event.id() == "zoom-in" {
                    handle.emit("menu:zoom-in", ()).ok();
                } else if event.id() == "zoom-out" {
                    handle.emit("menu:zoom-out", ()).ok();
                } else if event.id() == "fit-to-window" {
                    handle.emit("menu:fit-to-window", ()).ok();
                }
            });

            // Install native tablet pressure monitor (macOS only).
            // WebKit doesn't report real pen pressure via PointerEvent — this
            // bridges native NSEvent tablet data to the frontend.
            #[cfg(target_os = "macos")]
            tablet::install_tablet_monitor(app.handle().clone());

            Ok(())
        })
        .register_uri_scheme_protocol("efxasset", |app, request| {
            // Custom protocol to serve local files without asset scope restrictions.
            // Fixes 403 errors caused by macOS Unicode normalization (NFC/NFD)
            // on paths with accented characters (e.g. "Téléchargements").
            //
            // Supports Range requests (HTTP 206) required by <video> elements
            // for seeking via AVFoundation on macOS.
            let uri = request.uri();
            let raw_path = uri.path();
            let path = percent_decode_str(raw_path)
                .decode_utf8_lossy()
                .to_string();

            // WR-08: scope every request to canonical media roots mirroring
            // assetProtocol.scope — traversal, symlink escapes, directories,
            // and non-media extensions are refused before any IO.
            let allowed_roots = efxasset_allowed_roots(app.app_handle());
            let resolved = match resolve_efxasset_path(&path, &allowed_roots) {
                Ok(resolved) => resolved,
                Err(EfxassetRejection::NotFound) => {
                    return tauri::http::Response::builder()
                        .header("Access-Control-Allow-Origin", "*")
                        .status(404)
                        .body(Vec::new())
                        .unwrap();
                }
                Err(_) => {
                    return tauri::http::Response::builder()
                        .header("Access-Control-Allow-Origin", "*")
                        .status(403)
                        .body(Vec::new())
                        .unwrap();
                }
            };
            let path = resolved.to_string_lossy().to_string();

            // WR-08: Content-Type comes from the same shared table that gates
            // the extension allowlist — a served path always has Some(mime).
            let mime = match mime_for_efxasset_path(&path) {
                Some(mime) => mime,
                None => {
                    return tauri::http::Response::builder()
                        .header("Access-Control-Allow-Origin", "*")
                        .status(403)
                        .body(Vec::new())
                        .unwrap();
                }
            };

            let is_video = mime.starts_with("video/");

            // Get file metadata for Content-Length and Range support
            let metadata = match std::fs::metadata(&path) {
                Ok(m) => m,
                Err(_) => {
                    return tauri::http::Response::builder()
                        .header("Access-Control-Allow-Origin", "*")
                        .status(404)
                        .body(Vec::new())
                        .unwrap();
                }
            };
            let file_size = metadata.len();

            // Parse Range header for video seeking support
            let range_header = request
                .headers()
                .get("Range")
                .or_else(|| request.headers().get("range"))
                .and_then(|v| v.to_str().ok())
                .map(|s| s.to_string());

            if is_video {
                if let Some(range) = range_header {
                    // WR-07: resolve the spec through the pure helper — no
                    // unguarded u64 arithmetic, no unwrap_or fallbacks.
                    match resolve_byte_range(Some(range.as_str()), file_size) {
                        ByteRangeResolution::Unsatisfiable => {
                            return tauri::http::Response::builder()
                                .header("Content-Range", format!("bytes */{}", file_size))
                                .header("Access-Control-Allow-Origin", "*")
                                .status(416)
                                .body(Vec::new())
                                .unwrap();
                        }
                        ByteRangeResolution::Satisfied { start, end } => {
                            let length = end - start + 1;

                            use std::io::{Read, Seek, SeekFrom};
                            let mut file = match std::fs::File::open(&path) {
                                Ok(f) => f,
                                Err(_) => {
                                    return tauri::http::Response::builder()
                                        .header("Access-Control-Allow-Origin", "*")
                                        .status(404)
                                        .body(Vec::new())
                                        .unwrap();
                                }
                            };
                            // WR-07: seek/read failures surface as 500 — never
                            // a zero-filled or partial 206 body.
                            if file.seek(SeekFrom::Start(start)).is_err() {
                                return tauri::http::Response::builder()
                                    .header("Access-Control-Allow-Origin", "*")
                                    .status(500)
                                    .body(Vec::new())
                                    .unwrap();
                            }
                            let mut buf = vec![0u8; length as usize];
                            if file.read_exact(&mut buf).is_err() {
                                return tauri::http::Response::builder()
                                    .header("Access-Control-Allow-Origin", "*")
                                    .status(500)
                                    .body(Vec::new())
                                    .unwrap();
                            }

                            return tauri::http::Response::builder()
                                .header("Content-Type", mime)
                                .header("Accept-Ranges", "bytes")
                                .header(
                                    "Content-Range",
                                    format!("bytes {}-{}/{}", start, end, file_size),
                                )
                                .header("Content-Length", length.to_string())
                                .header("Access-Control-Allow-Origin", "*")
                                .status(206)
                                .body(buf)
                                .unwrap();
                        }
                    }
                }

                // No Range header — return full video with Accept-Ranges
                match std::fs::read(&path) {
                    Ok(data) => tauri::http::Response::builder()
                        .header("Content-Type", mime)
                        .header("Accept-Ranges", "bytes")
                        .header("Content-Length", file_size.to_string())
                        .header("Access-Control-Allow-Origin", "*")
                        .status(200)
                        .body(data)
                        .unwrap(),
                    Err(_) => tauri::http::Response::builder()
                        .header("Access-Control-Allow-Origin", "*")
                        .status(404)
                        .body(Vec::new())
                        .unwrap(),
                }
            } else {
                // Image / other files — full read, no-cache
                match std::fs::read(&path) {
                    Ok(data) => tauri::http::Response::builder()
                        .header("Content-Type", mime)
                        .header("Access-Control-Allow-Origin", "*")
                        .header("Cache-Control", "no-cache, no-store, must-revalidate")
                        .header("Pragma", "no-cache")
                        .status(200)
                        .body(data)
                        .unwrap(),
                    Err(_) => tauri::http::Response::builder()
                        .header("Access-Control-Allow-Origin", "*")
                        .status(404)
                        .body(Vec::new())
                        .unwrap(),
                }
            }
        })
        .invoke_handler(tauri::generate_handler![
            project::project_get_default,
            project::project_create,
            project::project_save,
            project::project_save_as_with_script_library,
            project::project_open,
            project::project_migrate_temp_images,
            project::path_exists,
            project::write_efx_paint_package_layer_file,
            project::read_efx_paint_package_layer_file,
            project::discard_efx_paint_package_staging,
            project::bind_efx_paint_package_transaction,
            project::publish_efx_paint_package_transaction,
            project::settle_efx_paint_package_transaction,
            project::recover_efx_paint_package_transaction,
            script_library::script_library_bind_saved_project,
            script_library::script_library_clear_active_project,
            script_library::script_library_scan,
            script_library::script_library_load,
            script_library::script_library_save,
            script_library::script_library_rename,
            script_library::script_library_delete,
            script_library::script_library_prepare_action_transaction,
            script_library::script_library_commit_action_transaction,
            script_library::script_library_discover_action_transaction,
            script_library::script_library_action_transaction_status,
            script_library::script_library_recover_action_transaction,
            script_library::script_library_acknowledge_action_transaction,
            script_library::script_library_release_action_history,
            script_library::script_library_migrate_saved_projects,
            script_library::script_library_encode_thumbnail_webp,
            image::image_get_info,
            image::import_images,
            image::remove_image_files,
            decal_conversion::convert_decal_pack,
            decal_conversion::cancel_decal_conversion,
            decal_conversion::clear_decal_conversion_cancels,
            decal_conversion::register_decal_conversion_batch,
            decal_conversion::cancel_decal_conversion_in_batch,
            decal_conversion::finish_decal_conversion_batch,
            decal_conversion::resolve_decal_pack_folder,
            decal_conversion::remove_decal_set,
            physic_paint_cache_commands::resolve_physic_paint_cache_root,
            physic_paint_cache_commands::publish_physic_paint_cache_generation,
            physic_paint_cache_commands::settle_physic_paint_cache_generation,
            physic_paint_cache_commands::hardlink_physic_paint_cache_frames,
            physic_paint_cache_commands::prepare_physic_paint_cache_generation,
            physic_paint_cache_commands::stage_physic_paint_cache_frame,
            physic_paint_cache_commands::discard_physic_paint_cache_staging,
            physic_paint_cache_commands::remove_physic_paint_cache_entry,
            frame_codec_commands::encode_webp_frame,
            frame_codec_commands::decode_webp_frame,
            efx_paint_media_commands::efx_paint_write_frame_media,
            efx_paint_media_commands::efx_paint_read_frame_media,
            efx_paint_media_commands::efx_paint_encode_brush_mask,
            efx_paint_media_commands::efx_paint_write_brush_asset,
            efx_paint_media_commands::efx_paint_decode_brush_mask,
            efx_paint_media_commands::efx_paint_read_brush_assets,
            brush_library::brush_library_write,
            brush_library::brush_library_decode,
            brush_library::brush_library_scan,
            brush_library::brush_library_delete,
            brush_library::brush_library_set_rotation,
            brush_responses::brush_responses_scan,
            brush_responses::brush_responses_save,
            brush_responses::brush_responses_rename,
            brush_responses::brush_responses_delete,
            brush_responses::brush_responses_merge,
            studio_script_snapshot_commands::studio_script_snapshot_write,
            studio_script_snapshot_commands::studio_script_snapshot_read,
            studio_script_snapshot_commands::studio_script_snapshot_delete,
            debug_capture::write_debug_capture,
            config::config_get_theme,
            config::config_set_theme,
            config::config_get_canvas_bg,
            config::config_set_canvas_bg,
            config::config_get_sidebar_width,
            config::config_set_sidebar_width,
            config::config_get_panel_heights,
            config::config_set_panel_heights,
            config::config_get_loop_enabled,
            config::config_set_loop_enabled,
            config::config_get_export_folder,
            config::config_set_export_folder,
            config::config_get_export_naming_pattern,
            config::config_set_export_naming_pattern,
            config::config_get_video_quality,
            config::config_set_video_quality,
            export::export_create_dir,
            export::export_write_png,
            export::export_count_existing_frames,
            export::export_open_in_finder,
            export::export_check_ffmpeg,
            export::export_download_ffmpeg,
            export::export_encode_video,
            export::export_cleanup_pngs,
            export::export_cleanup_file,
            get_physics_paint_launch_context,
            open_physics_paint_window,
            opened_urls,
        ])
        .build(tauri::generate_context!())
        .expect("error while building tauri application")
        .run(|app_handle, event| handle_run_event(app_handle, &event));
}

#[cfg(test)]
mod tests {
    use super::*;

    fn roto_launch_context() -> PhysicsPaintLaunchContext {
        PhysicsPaintLaunchContext {
            operation_id: "op-1".into(),
            layer_id: "layer-1".into(),
            project: None,
            layer_name: Some("Layer".into()),
            workflow_label: Some("PPaint #2 / Selected".into()),
            start_frame: 12,
            width: Some(1000),
            height: Some(650),
            fps: Some(24.0),
            document: Some(serde_json::json!({ "id": "layer-1", "version": 1, "activeTrackId": "track-1", "tracks": [] })),
            roto_background: Some(serde_json::json!({ "background": "canvas2", "grainStrength": 0.65 })),
            roto_playback: None,
            cached_roto_frames: Vec::new(),
            roto_interpolation_settings: None,
            audio_preview: None,
            document_audio: None,
        }
    }

    #[test]
    fn physics_paint_url_excludes_large_frame_payloads() {
        let url = physics_paint_url(&roto_launch_context());
        assert!(url.starts_with("/physics-paint?operationId="));
        assert!(url.contains("layerId=layer%2D1"));
        assert!(url.contains("startFrame=12"));
        assert!(url.contains("workflowLabel=PPaint%20%232%20%2F%20Selected"));
        assert!(!url.contains("cachedRotoFrames"));
        assert!(!url.contains("data:image"));
    }

    #[test]
    fn physics_paint_launch_context_is_cloneable_for_fetch_after_mount() {
        let cloned = roto_launch_context().clone();
        assert_eq!(cloned.start_frame, 12);
        assert_eq!(cloned.workflow_label.as_deref(), Some("PPaint #2 / Selected"));
        assert_eq!(cloned.roto_background.as_ref().unwrap()["background"], "canvas2");
    }

    #[test]
    fn physics_paint_launch_context_round_trips_the_v1_document() {
        // R1/R2/R3: the child fetches its launch context across the Tauri
        // boundary, and the v1.0 `document` carrier must survive that round-trip
        // or the Studio stays on its launchContext-null fallbacks (capacity 1,
        // fps 12, default background).
        let context = roto_launch_context();
        let json = serde_json::to_value(&context).unwrap();
        let deserialized: PhysicsPaintLaunchContext = serde_json::from_value(json).unwrap();
        assert_eq!(deserialized.document.as_ref().unwrap()["id"], "layer-1");
        assert_eq!(deserialized.document.as_ref().unwrap()["activeTrackId"], "track-1");
    }

    #[test]
    fn physics_paint_launch_context_round_trips_the_durable_project_id() {
        // quick-261023-l35: the Studio's script snapshot cache is keyed on the
        // DURABLE package identity (`projectId`), not the rotating `contextId`.
        // Without the field declared on this struct serde drops it on the
        // native launch path and every restore falls back to a different key.
        let mut context = roto_launch_context();
        context.project = Some(PhysicsPaintProjectContext {
            name: "Project".into(),
            saved: true,
            context_id: "context-rotating".into(),
            project_id: Some("project-durable".into()),
            script_library_authority: None,
        });
        let json = serde_json::to_value(&context).unwrap();
        assert_eq!(json["project"]["projectId"], "project-durable");
        assert_eq!(json["project"]["contextId"], "context-rotating");
        let deserialized: PhysicsPaintLaunchContext = serde_json::from_value(json).unwrap();
        let project = deserialized.project.as_ref().unwrap();
        assert_eq!(project.project_id.as_deref(), Some("project-durable"));
        assert_eq!(project.context_id, "context-rotating");
    }

    #[test]
    fn physics_paint_launch_context_round_trips_the_script_library_authority() {
        // quick 261230-gft follow-up 3: undeclared serde members drop on the
        // native launch path — the Studio realm's script recovery gate needs
        // project.scriptLibraryAuthority carried through event + invoke.
        let mut context = roto_launch_context();
        context.project = Some(PhysicsPaintProjectContext {
            name: "Project".into(),
            saved: true,
            context_id: "context-rotating".into(),
            project_id: None,
            script_library_authority: Some("authority-opaque".into()),
        });
        let json = serde_json::to_value(&context).unwrap();
        assert_eq!(json["project"]["scriptLibraryAuthority"], "authority-opaque");
        let deserialized: PhysicsPaintLaunchContext = serde_json::from_value(json).unwrap();
        assert_eq!(
            deserialized.project.as_ref().unwrap().script_library_authority.as_deref(),
            Some("authority-opaque")
        );
    }

    #[test]
    fn physics_paint_launch_context_round_trips_the_document_audio_section() {
        // 52.5 UAT round 6: without a `documentAudio` field serde silently
        // dropped the section, so a reopened project's clip reached the Studio
        // with no carrier — the monitor never decoded it and playback stayed
        // dead while the band still drew. Pin the member across the same
        // round-trip the child's `get_physics_paint_launch_context` fetch uses.
        // Reshaped (dup-clip-plays-audios-0): the section is the typed
        // {revision, clips[]} list — a member the struct does not declare now
        // fails this round-trip instead of passing through opaquely.
        let mut context = roto_launch_context();
        context.document_audio = Some(serde_json::from_value(serde_json::json!({
            "revision": 7,
            "clips": [
                { "clipId": "clip-1", "assetUrl": "efxasset://localhost/audio/dialogue.wav" }
            ]
        }))
        .unwrap());
        let json = serde_json::to_value(&context).unwrap();
        assert_eq!(json["documentAudio"]["clips"][0]["clipId"], "clip-1");
        let deserialized: PhysicsPaintLaunchContext = serde_json::from_value(json).unwrap();
        let section = deserialized.document_audio.as_ref().unwrap();
        assert_eq!(section.revision, 7);
        assert_eq!(section.clips.len(), 1);
        assert_eq!(section.clips[0].clip_id, "clip-1");
        assert_eq!(section.clips[0].asset_url, "efxasset://localhost/audio/dialogue.wav");
    }

    #[test]
    fn physics_paint_launch_context_round_trips_the_document_audio_clips_list() {
        // dup-clip-plays-audios-0 (261008-ig1 D-01 follow-up): the transport
        // carries EVERY placed clip — two refs, a distinct clipId per PLACED
        // clip, ONE shared assetUrl (a duplicate shares the imported file).
        // The section never carries `sourceId` (two-identity law). A struct
        // that does not declare `clips` (or an entry member) fails the
        // from_value below — this gate genuinely fails on a dropped member.
        let mut context = roto_launch_context();
        let section_json = serde_json::json!({
            "revision": 7,
            "clips": [
                { "clipId": "clip-1", "assetUrl": "efxasset://localhost/audio/dialogue.wav" },
                { "clipId": "clip-2", "assetUrl": "efxasset://localhost/audio/dialogue.wav" }
            ]
        });
        context.document_audio = Some(serde_json::from_value(section_json).unwrap());
        let json = serde_json::to_value(&context).unwrap();
        assert_eq!(json["documentAudio"]["clips"].as_array().unwrap().len(), 2);
        assert_eq!(json["documentAudio"]["clips"][1]["clipId"], "clip-2");
        let deserialized: PhysicsPaintLaunchContext = serde_json::from_value(json).unwrap();
        let section = deserialized.document_audio.as_ref().unwrap();
        assert_eq!(section.revision, 7);
        assert_eq!(section.clips.len(), 2);
        assert_eq!(section.clips[0].clip_id, "clip-1");
        assert_eq!(section.clips[1].clip_id, "clip-2");
        assert_eq!(section.clips[1].asset_url, "efxasset://localhost/audio/dialogue.wav");
        let reencoded = serde_json::to_string(section).unwrap();
        assert!(reencoded.contains("clipId"));
        assert!(!reencoded.contains("sourceId"));
    }

    #[test]
    fn physics_paint_launch_context_round_trips_the_audios_list() {
        // 261008-ig1 D-04 HARD GATE: the multi-clip `audios[]` list rides the
        // opaque `document` carrier, but the serde silent-drop pitfall is
        // exactly why this is pinned with a round-trip — a member the struct
        // does not declare vanishes on the native launch path and the Studio
        // child never sees the clip list. Two clip identities: distinct `id`
        // per placed clip, ONE shared `sourceId` (the imported file).
        let clip_a = serde_json::json!({
            "id": "clip-1",
            "sourceId": "asset-shared-1",
            "relativePath": "audio/6f9c6a90-d1b7-42e6-9b8e-5a44f8b11a11/dialogue.wav",
            "sourceRevision": 3,
            "startFrame": 48,
            "inFrame": 12,
            "outFrame": 108,
            "gain": -20,
            "fadeInFrames": 6,
            "fadeOutFrames": 12,
            "fadeInCurve": "exponential",
            "fadeOutCurve": "linear",
            "enabled": true
        });
        let clip_b = serde_json::json!({
            "id": "clip-2",
            "sourceId": "asset-shared-1",
            "relativePath": "audio/6f9c6a90-d1b7-42e6-9b8e-5a44f8b11a11/dialogue.wav",
            "sourceRevision": 3,
            "startFrame": 200,
            "inFrame": 0,
            "outFrame": 96,
            "gain": 15,
            "fadeInFrames": 0,
            "fadeOutFrames": 4,
            "fadeInCurve": "linear",
            "fadeOutCurve": "logarithmic",
            "enabled": false
        });
        let mut context = roto_launch_context();
        context.document = Some(serde_json::json!({
            "id": "layer-1",
            "version": 1,
            "activeTrackId": "track-1",
            "tracks": [],
            "audios": [clip_a, clip_b]
        }));
        let json = serde_json::to_value(&context).unwrap();
        assert_eq!(json["document"]["audios"].as_array().unwrap().len(), 2);
        let deserialized: PhysicsPaintLaunchContext = serde_json::from_value(json).unwrap();
        let document = deserialized.document.as_ref().unwrap();
        let audios = document["audios"].as_array().expect("audios list survives deserialize");
        assert_eq!(audios.len(), 2);
        for (index, expected_id) in ["clip-1", "clip-2"].iter().enumerate() {
            let clip = &audios[index];
            assert_eq!(clip["id"].as_str().unwrap(), *expected_id);
            assert_eq!(clip["sourceId"].as_str().unwrap(), "asset-shared-1");
            assert_eq!(
                clip["relativePath"].as_str().unwrap(),
                "audio/6f9c6a90-d1b7-42e6-9b8e-5a44f8b11a11/dialogue.wav"
            );
            assert_eq!(clip["sourceRevision"], 3);
            assert!(clip["startFrame"].is_number());
            assert!(clip["inFrame"].is_number());
            assert!(clip["outFrame"].is_number());
            assert!(clip["gain"].is_number());
            assert!(clip["fadeInFrames"].is_number());
            assert!(clip["fadeOutFrames"].is_number());
            assert!(clip["fadeInCurve"].is_string());
            assert!(clip["fadeOutCurve"].is_string());
            assert!(clip["enabled"].is_boolean());
        }
        // Per-clip settings survive distinctly — the two clips are not collapsed.
        assert_eq!(audios[0]["startFrame"], 48);
        assert_eq!(audios[0]["gain"], -20);
        assert_eq!(audios[0]["fadeOutCurve"], "linear");
        assert_eq!(audios[0]["enabled"], true);
        assert_eq!(audios[1]["startFrame"], 200);
        assert_eq!(audios[1]["gain"], 15);
        assert_eq!(audios[1]["fadeOutCurve"], "logarithmic");
        assert_eq!(audios[1]["enabled"], false);
        // Two identities, never overloaded: distinct clip ids, ONE shared file.
        assert_ne!(audios[0]["id"], audios[1]["id"]);
        assert_eq!(audios[0]["sourceId"], audios[1]["sourceId"]);
    }

    // WR-07: pure byte-range resolution for the efxasset video Range branch.
    // Intended signature:
    //   fn resolve_byte_range(range_header: Option<&str>, file_size: u64) -> ByteRangeResolution
    // with ByteRangeResolution::{Satisfied { start, end } | Unsatisfiable}.
    // The helper is pure: no IO, no Response building, no unguarded u64 math.

    fn assert_unsatisfiable(range_header: Option<&str>, file_size: u64) {
        assert!(
            matches!(resolve_byte_range(range_header, file_size), ByteRangeResolution::Unsatisfiable),
            "expected Unsatisfiable for {range_header:?} on file_size {file_size}"
        );
    }

    fn assert_satisfied(range_header: Option<&str>, file_size: u64, expected_start: u64, expected_end: u64) {
        match resolve_byte_range(range_header, file_size) {
            ByteRangeResolution::Satisfied { start, end } => {
                assert_eq!(start, expected_start, "start mismatch for {range_header:?}");
                assert_eq!(end, expected_end, "end mismatch for {range_header:?}");
                assert!(start <= end, "satisfied range must be non-empty");
                assert!(end < file_size, "satisfied end must stay inside the file");
            }
            ByteRangeResolution::Unsatisfiable => {
                panic!("expected Satisfied for {range_header:?} on file_size {file_size}")
            }
        }
    }

    #[test]
    fn resolve_byte_range_rejects_inverted_range() {
        assert_unsatisfiable(Some("bytes=100-50"), 1000);
        assert_unsatisfiable(Some("bytes=1-0"), 1000);
    }

    #[test]
    fn resolve_byte_range_rejects_start_beyond_file_end_without_allocation() {
        // Crafted out-of-file start: must be 416 territory — no allocation of
        // `end - start + 1` may ever be attempted for this input.
        assert_unsatisfiable(Some("bytes=99999999-"), 1000);
        assert_unsatisfiable(Some("bytes=1000-"), 1000);
        assert_unsatisfiable(Some("bytes=1000-1005"), 1000);
    }

    #[test]
    fn resolve_byte_range_open_ended_spans_to_file_end() {
        assert_satisfied(Some("bytes=100-"), 1000, 100, 999);
        assert_satisfied(Some("bytes=0-"), 1000, 0, 999);
    }

    #[test]
    fn resolve_byte_range_suffix_form_returns_last_k_bytes_clamped() {
        assert_satisfied(Some("bytes=-200"), 1000, 800, 999);
        // Suffix longer than the file clamps to the whole file.
        assert_satisfied(Some("bytes=-5000"), 1000, 0, 999);
        assert_satisfied(Some("bytes=-1000"), 1000, 0, 999);
    }

    #[test]
    fn resolve_byte_range_clamps_oversized_valid_end() {
        assert_satisfied(Some("bytes=0-999999"), 1000, 0, 999);
        assert_satisfied(Some("bytes=900-999999"), 1000, 900, 999);
    }

    #[test]
    fn resolve_byte_range_empty_file_is_always_unsatisfiable() {
        // file_size = 0: every form must reject without any subtraction
        // overflow (0 - 1 would wrap a u64).
        assert_unsatisfiable(Some("bytes=0-"), 0);
        assert_unsatisfiable(Some("bytes=0-0"), 0);
        assert_unsatisfiable(Some("bytes=-10"), 0);
        assert_unsatisfiable(Some("bytes=5-10"), 0);
    }

    #[test]
    fn resolve_byte_range_malformed_specs_are_unsatisfiable() {
        assert_unsatisfiable(Some("items=0-10"), 1000);
        assert_unsatisfiable(Some("bytes="), 1000);
        assert_unsatisfiable(Some("bytes=-"), 1000);
        assert_unsatisfiable(Some("bytes=abc-def"), 1000);
        assert_unsatisfiable(Some("bytes=0-1,5-6"), 1000);
        assert_unsatisfiable(Some("bytes=-0"), 1000);
        assert_unsatisfiable(Some("bytes=10--20"), 1000);
        assert_unsatisfiable(None, 1000);
    }

    #[test]
    fn resolve_byte_range_exact_full_file_and_single_byte() {
        assert_satisfied(Some("bytes=0-999"), 1000, 0, 999);
        assert_satisfied(Some("bytes=999-"), 1000, 999, 999);
        assert_satisfied(Some("bytes=-1"), 1000, 999, 999);
    }

    // WR-08: canonicalized path scoping + single shared extension/MIME table.
    // Intended signatures:
    //   fn mime_for_efxasset_path(path: &str) -> Option<&'static str>
    //   fn resolve_efxasset_path(decoded_path: &str, allowed_roots: &[PathBuf])
    //       -> Result<PathBuf, EfxassetRejection>
    // with EfxassetRejection::{NotFound, NotRegularFile, UnsupportedExtension, OutOfScope}.
    // SECURITY-TEST BOUNDARY: every fixture lives in a unique temp_dir
    // subdirectory with synthetic content — no real user or system file is
    // ever opened by these tests.

    use std::path::PathBuf;

    fn efxasset_fixture_dir(tag: &str) -> PathBuf {
        let dir = std::env::temp_dir().join(format!("efxasset-test-{tag}-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(&dir).unwrap();
        dir
    }

    #[test]
    fn mime_for_efxasset_path_maps_existing_image_and_video_extensions() {
        assert_eq!(mime_for_efxasset_path("/tmp/fixture/a.JPG"), Some("image/jpeg"));
        assert_eq!(mime_for_efxasset_path("/tmp/fixture/a.jpeg"), Some("image/jpeg"));
        assert_eq!(mime_for_efxasset_path("/tmp/fixture/a.png"), Some("image/png"));
        assert_eq!(mime_for_efxasset_path("/tmp/fixture/a.tiff"), Some("image/tiff"));
        assert_eq!(mime_for_efxasset_path("/tmp/fixture/a.tif"), Some("image/tiff"));
        assert_eq!(mime_for_efxasset_path("/tmp/fixture/a.heic"), Some("image/heic"));
        assert_eq!(mime_for_efxasset_path("/tmp/fixture/a.heif"), Some("image/heic"));
        assert_eq!(mime_for_efxasset_path("/tmp/fixture/a.webp"), Some("image/webp"));
        assert_eq!(mime_for_efxasset_path("/tmp/fixture/a.mp4"), Some("video/mp4"));
        assert_eq!(mime_for_efxasset_path("/tmp/fixture/a.m4v"), Some("video/mp4"));
        assert_eq!(mime_for_efxasset_path("/tmp/fixture/a.mov"), Some("video/quicktime"));
        assert_eq!(mime_for_efxasset_path("/tmp/fixture/a.webm"), Some("video/webm"));
        assert_eq!(mime_for_efxasset_path("/tmp/fixture/a.avi"), Some("video/x-msvideo"));
    }

    #[test]
    fn mime_for_efxasset_path_serves_decal_conversion_webp() {
        assert_eq!(
            mime_for_efxasset_path("/tmp/fixture/xflqebws_4K_Diffuse.webp"),
            Some("image/webp")
        );
        assert_eq!(
            mime_for_efxasset_path("/tmp/fixture/xflqebws_4K_Diffuse_thumb.WEBP"),
            Some("image/webp")
        );
    }

    #[test]
    fn mime_for_efxasset_path_maps_imported_audio_extensions() {
        assert_eq!(mime_for_efxasset_path("/tmp/fixture/a.wav"), Some("audio/wav"));
        assert_eq!(mime_for_efxasset_path("/tmp/fixture/a.mp3"), Some("audio/mpeg"));
        assert_eq!(mime_for_efxasset_path("/tmp/fixture/a.aac"), Some("audio/aac"));
        assert_eq!(mime_for_efxasset_path("/tmp/fixture/a.flac"), Some("audio/flac"));
        assert_eq!(mime_for_efxasset_path("/tmp/fixture/a.m4a"), Some("audio/mp4"));
        assert_eq!(mime_for_efxasset_path("/tmp/fixture/a.aif"), Some("audio/aiff"));
        assert_eq!(mime_for_efxasset_path("/tmp/fixture/a.AIFF"), Some("audio/aiff"));
    }

    #[test]
    fn mime_for_efxasset_path_rejects_unsupported_and_extensionless() {
        assert_eq!(mime_for_efxasset_path("/tmp/fixture/a.txt"), None);
        assert_eq!(mime_for_efxasset_path("/tmp/fixture/a.exe"), None);
        assert_eq!(mime_for_efxasset_path("/tmp/fixture/noext"), None);
        assert_eq!(mime_for_efxasset_path("/tmp/fixture/.png"), None);
    }

    #[test]
    fn resolve_efxasset_path_serves_regular_media_file_inside_allowed_root() {
        let dir = efxasset_fixture_dir("inscope");
        let root = std::fs::canonicalize(&dir).unwrap();
        let file = dir.join("clip.mp4");
        std::fs::write(&file, b"fixture").unwrap();

        let resolved = resolve_efxasset_path(file.to_str().unwrap(), std::slice::from_ref(&root)).unwrap();
        assert_eq!(resolved, std::fs::canonicalize(&file).unwrap());

        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn resolve_efxasset_path_rejects_traversal_escaping_allowed_root() {
        let dir = efxasset_fixture_dir("traversal");
        let root = std::fs::canonicalize(&dir).unwrap();
        // Synthetic media file OUTSIDE the root but still inside temp_dir.
        let outside_name = format!("efxasset-test-outside-{}.png", std::process::id());
        let outside_file = std::env::temp_dir().join(&outside_name);
        std::fs::write(&outside_file, b"fixture").unwrap();

        let traversal = format!("{}/../{}", dir.to_str().unwrap(), outside_name);
        let result = resolve_efxasset_path(&traversal, std::slice::from_ref(&root));
        assert_eq!(result, Err(EfxassetRejection::OutOfScope));

        let _ = std::fs::remove_file(&outside_file);
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    #[cfg(unix)]
    fn resolve_efxasset_path_rejects_symlink_escaping_allowed_root() {
        let dir = efxasset_fixture_dir("symlink");
        let root = std::fs::canonicalize(&dir).unwrap();
        let outside_file = std::env::temp_dir().join(format!("efxasset-test-symlink-target-{}.png", std::process::id()));
        std::fs::write(&outside_file, b"fixture").unwrap();
        let link = dir.join("link.png");
        std::os::unix::fs::symlink(&outside_file, &link).unwrap();

        let result = resolve_efxasset_path(link.to_str().unwrap(), std::slice::from_ref(&root));
        assert_eq!(result, Err(EfxassetRejection::OutOfScope));

        let _ = std::fs::remove_file(&outside_file);
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn resolve_efxasset_path_rejects_directories_and_missing_paths() {
        let dir = efxasset_fixture_dir("notfile");
        let root = std::fs::canonicalize(&dir).unwrap();
        let sub = dir.join("subdir.png");
        std::fs::create_dir_all(&sub).unwrap();

        assert_eq!(
            resolve_efxasset_path(sub.to_str().unwrap(), std::slice::from_ref(&root)),
            Err(EfxassetRejection::NotRegularFile)
        );
        let missing = dir.join("missing.png");
        assert_eq!(
            resolve_efxasset_path(missing.to_str().unwrap(), std::slice::from_ref(&root)),
            Err(EfxassetRejection::NotFound)
        );

        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn resolve_efxasset_path_rejects_unsupported_extension_inside_allowed_root() {
        let dir = efxasset_fixture_dir("badext");
        let root = std::fs::canonicalize(&dir).unwrap();
        for name in ["notes.txt", "tool.exe", "extensionless"] {
            let file = dir.join(name);
            std::fs::write(&file, b"fixture").unwrap();
            assert_eq!(
                resolve_efxasset_path(file.to_str().unwrap(), std::slice::from_ref(&root)),
                Err(EfxassetRejection::UnsupportedExtension),
                "expected UnsupportedExtension for {name}"
            );
        }

        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn resolve_efxasset_path_serves_audio_extensions_inside_allowed_root() {
        let dir = efxasset_fixture_dir("audio");
        let root = std::fs::canonicalize(&dir).unwrap();
        for ext in ["aif", "aiff", "wav", "mp3", "aac", "flac", "m4a"] {
            let file = dir.join(format!("track.{ext}"));
            std::fs::write(&file, b"fixture").unwrap();
            let resolved = resolve_efxasset_path(file.to_str().unwrap(), std::slice::from_ref(&root))
                .unwrap_or_else(|err| panic!("expected audio fixture .{ext} to be served, got {err:?}"));
            let mime = mime_for_efxasset_path(resolved.to_str().unwrap()).unwrap();
            assert!(mime.starts_with("audio/"), "expected audio/* MIME for .{ext}");
        }

        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn resolve_efxasset_path_uses_component_boundaries_not_string_prefix() {
        let dir = efxasset_fixture_dir("boundary");
        let root = std::fs::canonicalize(&dir).unwrap();
        // Sibling directory whose canonical path STRING starts with the
        // root's string but is not a path-component descendant.
        let sibling = std::env::temp_dir().join(format!("{}-evil", dir.file_name().unwrap().to_str().unwrap()));
        let _ = std::fs::remove_dir_all(&sibling);
        std::fs::create_dir_all(&sibling).unwrap();
        let file = sibling.join("stolen.png");
        std::fs::write(&file, b"fixture").unwrap();

        let result = resolve_efxasset_path(file.to_str().unwrap(), std::slice::from_ref(&root));
        assert_eq!(result, Err(EfxassetRejection::OutOfScope));

        let _ = std::fs::remove_dir_all(&sibling);
        let _ = std::fs::remove_dir_all(&dir);
    }
}
