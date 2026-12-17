# EFX-Motion Editor

## What This Is

A macOS desktop application for creating cinematic stop-motion films from photography keyframes. Users import key photographs, arrange them into timed sequences at 15/24 fps, add overlay layers (static images, image sequences, videos, paint/rotopaint) with blend modes, transforms, and keyframe animation, apply cinematic FX effects (film grain, vignette, color grade, blur, dirt/scratches, light leaks) and GLSL shader effects (17 Shadertoy + 18 GL transitions), add fade/cross-dissolve/GL transitions, import audio with waveform visualization and beat-synced editing, draw frame-by-frame with pressure-sensitive brush/shape/fill tools and onion skinning with expressive brush FX (watercolor, ink, charcoal, pencil, marker) via p5.brush with spectral pigment mixing, manage strokes with drag-reorder, visibility toggles, and multi-select, edit stroke paths as bezier curves with interactive anchor/handle manipulation, edit keyframe positions directly on canvas via motion path, apply per-layer GLSL velocity motion blur with shutter angle controls, preview in real-time on a canvas-based timeline with fullscreen mode, and export as PNG image sequences or video (ProRes/H.264/AV1) with audio and motion blur sub-frame accumulation. Built with Tauri 2.0 (Rust) + Preact + Preact Signals + Motion Canvas + Tailwind CSS v4. v0.1.0 delivered the editing foundation; v0.2.0 completed the pipeline with keyframe animation, GPU blur, content overlays, transitions, and multi-format export; v0.3.0 added audio with beat sync, GLSL shader effects/transitions, solid sequences with gradients, and a streamlined 2-panel adaptive sidebar; v0.4.0 added canvas motion path editing and frame-by-frame paint/rotopaint layers; v0.5.0 added expressive brush rendering with spectral pigment mixing and per-layer GLSL velocity motion blur with sub-frame accumulation for export; v0.6.0 added stroke management, bezier path editing, and paint workflow UX improvements; v0.7.0 migrated to a pnpm monorepo (app/ + packages/efx-physic-paint/) with a 3-mode paint system and color picker polish; v0.8.0 proved efx-physic-paint as a standalone interactive physics paint app/window with a deterministic physical-frame Roto timeline (durable cache, generated interpolation, multi-select group operations, Roto Script Play fusion, durable script library) and render-path performance via a structural/frame-split signal graph; v0.9.0 delivered PlayScript application modes, linked Hold Loop Clips with the Integrated Loop Rail, Timeline Toolbox, and a signed/notarized release; v1.0.0 turned one parent Paint layer into a complete multi-track frame animation document — a versioned EFX Paint document with stable internal track IDs, track-local state, an internal multi-track timeline, a deterministic compositor producing one flattened parent raster per frame, a fixed Background track with Loop Clips, a photo/reference track with Reveal, a read-only audio preview plus a document sound track, HD native-resolution paint with a bytes/WebP frame runtime, a clean-break references-only `.mce` package format, paint-content export, and a signed/notarized 1.0.0 release; v1.0.1 was the debt patch; v2.0.0 rebuilt the paint side as a single Water color workstation — the app runs on Preact 11 with exactly one `preact` copy, the Studio script law lives in a Preact-free engine-agnostic `efx-paint-host` (generic `StudioStroke<P>` / `EngineAdapter<P>` over a 60 Hz integer tick grid), and a clean-room `efx-watercolor` engine paints deterministic spectral watercolour (wet-in-wet blooms, wet-on-dry edges, tide lines, four tools, a preset-only brush library, a 13-paper pack baked into the sheet) — shipped as a signed/notarized 2.0.0 release. v2.0.1 was the rail-editing patch: a normal Key Rail converts to a Standard cycle through the existing Edit Rail flow, single-key drags follow Law A on Motion/Static/Reveal rails, + Key or paint after a rail dissolves it into one contiguous segment behind a one-shot Convert/New-rail prompt, and the Studio timeline adopted the locked v7 rail interface (four rail types, dim/bright palettes, 16×22 cells, blue playhead) with no motion channels and no `.mce` schema change. v2.1.0 made every rail an animatable object — independent Motion keys (Position, Scale, Rotation, Opacity) evaluated in rail-local time and applied once at the compositor with the v7 channel lanes — then added 0.25×–4× timeline frame-density zoom from one pitch authority, a pen-drawn vector painting tool with per-vertex size and colour plus per-stroke style, and painted-stroke curve editing that re-bakes from its recovered pre-script base across every Loop Clip occurrence. v2.2.0 made the brush tip a real imported stamp — a machine-level 512×512 texture library and per-stroke textureId in AQTL v4 — and gave paint weight: one Viscosity global, named Mediums, a document-resolution thickness field lit as an emboss against a document Light, a `Body` order term with a coverage composite, Kubelka-Munk scattering, medium-grouped brushes, and a per-bristle acrylic deposit.

## Core Value

Users can import key photographs, arrange them into timed sequences with FX layers, preview in real-time, and export as PNG image sequences — the complete stop-motion-to-cinema pipeline must work end-to-end.

## Requirements

### Validated

- ✓ Tauri 2.0 + Preact + Vite + Tailwind v4 scaffold with IPC bridge and asset protocol — v0.1.0
- ✓ Motion Canvas player embedding with signal store architecture (6 stores) — v0.1.0
- ✓ React UI prototype converted to Preact with dark theme and all panels — v0.1.0
- ✓ Image import via drag-and-drop and file dialog with Rust thumbnail generation — v0.1.0
- ✓ Image pool with LRU eviction for memory safety — v0.1.0
- ✓ Project management (create, save, open, auto-save, recent projects, .mce format v4) — v0.1.0
- ✓ Global app config persists between sessions — v0.1.0
- ✓ Sequence management (create, duplicate, delete, reorder, key photos with hold duration) — v0.1.0
- ✓ Per-sequence frame rate and resolution settings — v0.1.0
- ✓ Canvas-based timeline with virtualized frame rendering, playhead, scrubbing, zoom — v0.1.0
- ✓ Real-time preview playback at project fps with step forward/backward — v0.1.0
- ✓ Preview zoom/pan and sequence reorder on timeline — v0.1.0
- ✓ Audio-sync-ready clock architecture (performance.now() delta accumulation) — v0.1.0
- ✓ Store lifecycle fixes (clean reset on project switch, no data bleed) — v0.1.0
- ✓ Undo/redo command pattern engine (100+ levels) — v0.1.0
- ✓ Keyboard shortcuts (Space, arrows, JKL shuttle, Cmd+Z/S/N/O, ?, Delete) — v0.1.0
- ✓ Multi-layer compositing with static image, image sequence, and video layers — v0.1.0
- ✓ Blend modes (normal, screen, multiply, overlay, add) and opacity per layer — v0.1.0
- ✓ Layer transforms (position, scale, rotation, crop) — v0.1.0
- ✓ Context-sensitive properties panel — v0.1.0
- ✓ Cinematic FX effects (film grain, vignette, color grade, dirt/scratches, light leaks) — v0.1.0
- ✓ FX as timeline-level sequences with draggable range bars — v0.1.0
- ✓ Resolution-independent FX parameters — v0.1.0
- ✓ 3-level UI theme system (dark/medium/light) with CSS variable architecture — v0.2.0
- ✓ Canvas zoom/pan with keyboard shortcuts, pinch gestures, and fit-to-window — v0.2.0
- ✓ GPU-accelerated WebGL2 blur with CPU StackBlur fallback — v0.2.0
- ✓ Live canvas transform manipulation (move, scale, rotate) with handles — v0.2.0
- ✓ Per-layer keyframe animation with interpolation curves (linear, ease-in, ease-out, ease-in-out) — v0.2.0
- ✓ Content overlay layers (static image, image sequence, video) as timeline-level sequences — v0.2.0
- ✓ Redesigned sidebar with 3 resizable sub-windows, inline key photos, keyframe navigation — v0.2.0
- ✓ Fade/cross-dissolve transitions with opacity and solid color modes — v0.2.0
- ✓ Export as PNG image sequence with resolution multipliers, progress, metadata sidecars — v0.2.0
- ✓ Video export (ProRes/H.264/AV1) via FFmpeg auto-provisioning — v0.2.0
- ✓ Full-speed playback mode and fullscreen canvas with letterboxed preview — v0.2.0
- ✓ Sequence isolation (solo) and global loop playback toggle — v0.2.0
- ✓ Linear timeline layout mode with togglable stacked/linear views — v0.2.0
- ✓ Lucide-preact SVG icon buttons with keyboard shortcut tooltips — v0.2.0
- ✓ Tabbed shortcuts overlay with 7 groups and full keyboard navigation — v0.2.0
- ✓ Timeline vertical scrollbar with playback auto-scroll — v0.2.0
- ✓ Solid color and transparent key entries with full data pipeline, UI controls, and rendering — v0.3.0
- ✓ Audio import with waveform visualization, synced playback, volume/fade controls, timeline interactions — v0.3.0
- ✓ Media in-use tracking with color-coded badges, usage popovers, and cascade removal with undo — v0.3.0
- ✓ GLSL shader effects: WebGL2 runtime, 17 Shadertoy-ported effects, ShaderBrowser, parameter controls — v0.3.0
- ✓ GL transitions: 18 curated gl-transitions.com shaders, dual-texture WebGL2 pipeline, timeline/sidebar integration — v0.3.0
- ✓ Audio export with BPM detection, beat markers, snap-to-beat, auto-arrange strategies — v0.3.0
- ✓ Collapsible key photo lists, global solo mode (S key), gradient fills (linear/radial/conic) — v0.3.0
- ✓ Adaptive 2-panel sidebar with sequence/layer view switching, Layers icon with count badge — v0.3.0
- ✓ Tailwind v4 syntax migration across 33 component files — v0.3.0
- ✓ Project format .mce v8→v13 progressive migration with full backward compatibility — v0.3.0
- ✓ Canvas motion path with After Effects-style dotted trail, keyframe circle markers, and drag-to-reposition interaction — v0.4.0
- ✓ Paint/rotopaint layer with perfect-freehand brush engine, 7 drawing tools, onion skinning, flood fill, and sidecar persistence — v0.4.0
- ✓ Tablet pen support with pressure sensitivity, tilt modulation, and coalesced pointer events — v0.4.0
- ✓ Project format .mce v14 with paint layer sidecar persistence — v0.4.0
- ✓ Paint brush styles (watercolor, ink, charcoal, pencil, marker) via p5.brush standalone rendering — v0.5.0
- ✓ Spectral pigment mixing (Kubelka-Munk) for physically-based color blending — v0.5.0
- ✓ Watercolor bleed, paper texture, and flow field distortion for organic rendering — v0.5.0
- ✓ Grain/texture post-effects and edge darkening per brush style — v0.5.0
- ✓ Brush style UI selector with SVG thumbnails in PaintProperties panel — v0.5.0
- ✓ Non-destructive FX workflow: draw flat, select, apply style, flatten for performance — v0.5.0
- ✓ Per-frame FX cache with spectral mixing across overlapping strokes — v0.5.0
- ✓ GLSL per-layer velocity motion blur for real-time preview — v0.5.0
- ✓ Sub-frame accumulation buffer for high-quality export (Float32 averaging, 8-128 samples) — v0.5.0
- ✓ Combined GLSL + sub-frame motion blur pipeline for export — v0.5.0
- ✓ Motion blur shutter angle UI control and preview toolbar toggle — v0.5.0
- ✓ Motion blur export settings (sample count, shutter angle override) — v0.5.0
- ✓ Project-level motion blur settings with .mce v15 persistence — v0.5.0
- ✓ Export selected sequence only option — v0.5.0
- ✓ Alt+drag duplicate stroke in roto paint edit mode — v0.6.0
- ✓ Non-uniform scale for paint layer strokes — v0.6.0
- ✓ Stroke interactions (move, rotate, scale, undo/redo) with correct hit-testing — v0.6.0
- ✓ Paint properties panel reorganized with space optimization and cleaner buttons — v0.6.0
- ✓ Isolation-scoped layer creation (add layer only on isolated sequence) — v0.6.0
- ✓ Denser motion path interpolation dots for short sequences — v0.6.0
- ✓ Bezier/spline stroke path editing with anchor/handle manipulation — v0.6.0
- ✓ Add, move, and delete bezier control points on existing strokes — v0.6.0
- ✓ Stroke list panel with drag-reorder, delete, selection sync, and visibility toggle — v0.6.0
- ✓ Paint undo/redo FX cache invalidation and visual refresh for all operations — v0.7.0 Phase 33
- ✓ Brush preferences persistence (color, size) with session restore — v0.7.0 Phase 33
- ✓ Circle cursor overlay at brush size with zoom scaling — v0.7.0 Phase 33
- ✓ 3-mode paint system (flat/FX/physical-placeholder) with per-frame mode exclusivity — v0.7.0 Phase 33
- ✓ Inline color picker with 4 modes (Box/TSL/RVB/CMYK) and swatches — v0.7.0 Phase 33
- ✓ Modal color picker: no buttons, no overlay, positioned near mouse — v0.7.0 Phase 33
- ✓ FX stroke wireframe overlay for selection visibility — v0.7.0 Phase 33
- ✓ Stroke draw-reveal animation with speed-based distribution — v0.7.0 Phase 33
- ✓ Inline color picker positioned adjacent to canvas (left panel, 260px) — v0.7.0 Phase 33
- ✓ efx-physic-paint is runnable and testable as a standalone interactive physics paint app/window before editor integration — v0.8.0 Phase 35
- ✓ One Physics Paint Roto frame can be cached into EFX Motion, drawn in preview, preserved through project save/load, and reopened as a cached visual reference — v0.8.0 Phase 36.3
- ✓ Physics Paint Roto timeline cells distinguish empty, cached, editable/current, generated/render-only, background-only, dirty, and saving states with semantic labels, non-color visual cues, and compact legend/status copy — v0.8.0 Phase 36.5
- ✓ Physics Paint dirty Roto frames save automatically on leave with source-frame feedback, latest-destination queuing, and failure retention — v0.8.0 Phase 36.6 (superseded by automatic live pixel caching, quick 260714-ail)
- ✓ Automatic live pixel caching for Physics Paint Roto with durable reopen and projected/distant key behavior — v0.8.0 quick 260714-ail
- ✓ Stop-motion animators can duplicate, insert, delete, copy, and paste real Physics Paint Roto keys with clean cache/cell/canvas state — v0.8.0 Phase 36.7
- ✓ Physics Paint Roto timeline ships the approved final UI: fixed-geometry strip with grouped controls, guarded icon actions with styled tooltips, elastic status capsule, real-key diamonds on the EFX Motion layer, + Key empty-paint promotion, resizable sidebar sections, and Scripts panel script actions — v0.8.0 Phase 36.15
- ✓ Multiple real Physics Paint Roto keys can be selected (including Select All) and group-dragged, deleted, and Force-Spaced as one atomic transaction over the canonical physical-frame model, with full downstream parity and regression-locked behavior — v0.8.0 Phase 37
- ✓ Selected real Roto keys support reusable group Copy/Paste with stable physical offsets, fresh identities, atomic rejection, one Undo/Redo action, and single-key parity; the capsule and viewport tooltips use the approved current-cell and flat multiline presentation — v0.8.0 Phase 38
- ✓ Physics Paint Studio navigation preserves the canvas-first timing architecture while localizing static UI, Workflow cells, CanvasMount/Efx ownership, and deterministic render/lifecycle instrumentation — v0.8.0 Phase 38.1
- ✓ efx-physic-paint standalone demo shell runs via pnpm/Vite with live interactive canvas — v0.8.0 Phase 34
- ✓ Physics Paint UI rebuild with session persistence and output proof (inspect/save/export) — v0.8.0 Phase 36
- ✓ Physics Paint explicit Roto close behavior (discard / cancel / save-close) — v0.8.0 Phase 36.4
- ✓ Signals-backed Roto session/key state boundary replacing the Studio god-component — v0.8.0 Phase 36.8
- ✓ Cached Roto timed Play/Stop preview with auto-play — v0.8.0 Phase 36.9
- ✓ Span-aware missing Roto frame resolution for preview with export parity — v0.8.0 Phase 36.10
- ✓ Cached real-key repaint merging prior cached alpha with new live alpha — v0.8.0 Phase 36.11
- ✓ Integer-gap Roto interpolation deriving strict interior frames between adjacent real keys — v0.8.0 Phase 36.12
- ✓ Dynamic interpolation spacing for Roto keys — v0.8.0 Phase 36.13
- ✓ Deterministic physical-frame Roto timeline cutover: stable keyId, direct appFrame, atomic acknowledged transactions (Insert/Delete/Drag/Force Spacing/Undo/Redo) — v0.8.0 Phase 36.14
- ✓ Tauri-native frame sync between editor timeline and standalone Physics Paint window (physic-paint:seek-frame, EDIT-02) — v0.8.0 quick 260801-azb
- ✓ EFX Paint Scripts auto-hydration: saved-project scripts and Save Script appear without manual Refresh — v0.9.0 Phase 39 (quick 260804-f2q)
- ✓ Legible macOS app icon regenerated from SPECS/efxmotioneditor-icon-2.png via the Tauri pipeline; tracked generated icons remain release authority, packaged-icon metadata proven on a fresh unsigned build — v0.9.0 Phase 40
- ✓ Desktop build hygiene: chunkSizeWarningLimit 1100 documented and test-pinned; 4 triage-approved mixed-import corrections with non-return assertions — v0.9.0 Phase 40
- ✓ EFX Paint audio preview monitoring: read-only main-editor audio in the child window, frame-synchronized (anchor model, silent scrub, loop-wrap re-seek, 40ms drift correction), revisioned launch payload + push updates, doubled-audio ownership guard with auto-resume, session-local toggle, engine release on close, D-04-proven single-token CSP grant; native packaged UAT approved — v0.9.0 Phase 41
- ✓ PlayScript application modes + color override: progressive vs static/hold modes generating one source cycle of real keys, application-time color-only override fed live from the brush color (read-only, snapshot at Generate, erase strokes excluded), application-time Motion, Hold Loop repeat/infinity as Phase 43 loop intent (Requested/Effective readout only — never materialized), two-line success-only Scripts panel summary, compact dark draggable modal (approved playscript-proposal direction); native UAT approved — v0.9.0 Phase 42
- ✓ Linked Hold Loop Clips (cycle × repeat 1..∞) with filmstrip timeline visualization, no duplicated source assets — v0.9.0 Phase 43 (Validated in Phase 43: Hold Loop Clips + Integrated Loop Rail)
- ✓ Timeline toolbox + directional Push tool: ToolCase popover relocating Interpolation + Key Spacing (zero behavior change), and a mode-toggle Push tool (anchor resolved from the rail under the pointer, moved set = anchor + everything at/after its start, one rigid atomic transaction with one Undo/Redo, nearest-boundary/capacity clamp, straddle guard, persistent 43.1 gap breaks, full drag preview); native UAT approved — v0.9.0 Phase 43.5 (Validated in Phase 43.5: Timeline Toolbox + Directional Push Tools)
- ✓ Multi-rail selection + batch operations: explicit session-only rail-set selection (plain/toggle/range/union gestures across Key/Motion/Static rails, canonical ordering, fail-closed reconcile), batch Move Rails (rigid clamped translation), direct no-modal Delete Rails, Key Spacing on set with per-rail fixed anchors, and Solo playback presentation filter — every batch op is one atomic history command with exact pre-op selection restore on Undo/Redo (G-43.6-2 undo/recovery-lease defects closed); native UAT approved — v0.9.0 Phase 43.6 (Validated in Phase 43.6: Multi-Rail Selection and Batch Operations)
- ✓ New versioned v1.0 EFX Paint document owned by one parent layer ID, with stable internal track IDs, document revision, and active track ID — v1.0.0 Phase 45
- ✓ Clean-break creation of one fresh default Paint track and one fixed Background track for every new v1.0 EFX Paint document; pre-v1.0 Paint data rejected explicitly — v1.0.0 Phase 45
- ✓ Track-local Paint/Roto/PlayScript frames, linked Hold Loop Clips, caches, revision, and dirty state — v1.0.0 Phase 46
- ✓ Internal multi-track timeline inside EFX Paint Studio: add/rename/duplicate/delete/reorder, active selection, hide/solo, opacity, blend mode — v1.0.0 Phase 47
- ✓ Deterministic internal compositor resolving all Paint tracks into one flattened parent-layer raster per frame — v1.0.0 Phase 48
- ✓ Fixed Background track with imported still/sequence Loop Clips, finite/infinite repeat, gaps, and solid/transparent fallback — v1.0.0 Phase 49
- ✓ Photo/reference track (reference-only / reveal-source / masked-transform-source), excluded from ordinary flattened output — v1.0.0 Phase 50
- ✓ Read-only main-editor audio preview synchronized to the shared application-frame cursor during internal track playback — v1.0.0 Phase 51 (delivered via quicks 260902-cfa + amendments)
- ✓ Shared mask compositor and Reveal using photo source plus internal Paint/PlayScript coverage — v1.0.0 Phase 52
- ✓ Any project containing paint exports its painted frames end-to-end — dense per-frame compositor enumeration (FrameEntry content/paint/gap union), paint-only and mixed projects, both canvas orientations, selected-fx export with fx inFrame > 0 included (CR-01) — v1.0.0 Phase 52.3
- ✓ Modern frame runtime: bytes/ImageBitmap frame identity, Rust WebP-lossless codec, byte-budgeted 512 MB LRU, working-resolution cap raised to 1920 — v1.0.0 Phase 52.1
- ✓ References-only `.mce` package: manifest + `layers/*.json` + `frames/*.webp` with transactional multi-file save, digest-verified lazy read-back, and explicit pre-1.0 refusal — v1.0.0 Phase 52.2
- ✓ Real-paint structured bristle footprint replacing salt-and-pepper deposit (seeded Poisson lanes, single finalize wet deposit, source-shape gates) — v1.0.0 Phase 52.4
- ✓ Physic Paint document sound track: Studio waveform/reposition/trim, main-editor mixed playback, `.mce` reference persistence, export mix — v1.0.0 Phase 52.5
- ✓ Integrated v1.0.0 acceptance: all six REL-01 gates green, 42-row signed-bundle UAT (36 pass / 6 na / 0 fail), signed/notarized 1.0.0 release published as GitHub Latest — v1.0.0 Phase 53
- ✓ Staged export progress (preparation / rendering / encoding) with cancel-during-prep — quick 260919-sns
- ✓ Display-class save token (PKG-06/BKG-09): display-only edits survive save → close → reopen — v1.0.1 Quick 1 (261012-c9a)
- ✓ Video import joins the disk-reference law (VID-01..03): never-copy, `source_path` verbatim, `video_assets` declared in both languages — v1.0.1 Quick 2 (261012-d6q)
- ✓ Document-sound decode readiness (SND-01..02): playback/export await or refuse, never silently drop — v1.0.1 Quick 3 (261012-exn)
- ✓ Export video readiness (VID-04): no loading placeholder baked into exported frames — v1.0.1 Quick 4 (261012-kxg)
- ✓ Export mux duration law (EXP-01): container audio and video streams share the shorter duration — v1.0.1 Quick 5 (261013-ctd)
- ✓ Motion-blur prefs persistence (MBL-01): `enabled`, `shutter_angle`, `preview_quality`, `export_sub_frames` survive reopen — v1.0.1 Quick 6 (261013-fdh)
- ✓ TS↔Rust field-diff contract test enforcing the dual-language `.mce` law mechanically — v1.0.1 Quick 6 (261013-fdh)
- ✓ Preact 11 with `@preact/signals`: probe-first gate, exactly one `preact` copy, JSX-namespace migration, `paintVersion` discipline preserved — v2.0.0 (RUN-01..06)
- ✓ Engine-agnostic `efx-paint-host`: animation schedules, traceSeed, script envelope, 60 Hz integer tick grid — v2.0.0 (HOST-01/02/04, DATA-03)
- ✓ Format-identical host split verified by a pre-move golden before engine-1 was retired — v2.0.0 (HOST-03, superseded: engine-1 retired by 261027-klx)
- ✓ Four named fail-closed Apply refusals with a no-partial-write pin — v2.0.0 (HOST-05, DATA-02)
- ✓ Clean-room watercolour engine: wet-in-wet blooms, wet-on-dry edges, tide lines that survive into baked frames — v2.0.0 (AQUA-01..08)
- ✓ Four tools only (`brush | water | pen | lift`) and the 8-global + per-brush option surface — v2.0.0 (AQUA-02, AQUA-04)
- ✓ Preset brush library (custom PNG/JPG tip import retired pre-publish) — v2.0.0 (AQUA-03 superseded)
- ✓ Deterministic replay: same script ⇒ same pixels, FNV-1a traceSeed per stroke, no `Math.random()` in deposit/sim — v2.0.0 (AQUA-06)
- ✓ Studio script law for aquarelle: record → play physics (no forced Dry) → WebP bake (`diffusionFrames` ≤ 600) → cache; bake survives leaving the frame — v2.0.0 (AQUA-05, AQUA-07)
- ✓ 13-paper library (10 procedural + 3 recovered real scans), paper baked into the sheet with a cache fingerprint — v2.0.0 (PAPER-01, PAPER-02 superseded: engine-baked)
- ✓ Paper display state on the document/fond: saves/reopens, grain pair (strength/scale) undoable; paper-id undo dropped by product decision — v2.0.0 (PAPER-03)
- ✓ Real paper backgrounds (`paper_1/2/3.jpg`) recovered into the Studio paper library — v2.0.0 (PAPER-04)
- ✓ ONE shared Studio engine (script, cache, timeline); no module-switching surface and no Krita placeholder ships — v2.0.0 (MOD-03, MOD-01/02/06 superseded pre-publish)
- ✓ Brush-pack snapshot carried inline in `.mce`; cross-engine Apply refuses with a named visible error — v2.0.0 (MOD-04 superseded: preset-only, MOD-05)
- ✓ Every new `.mce` field declared in BOTH TS and Rust under the field-diff pin — v2.0.0 (DATA-04)
- ✓ Clean break with no migration code or compatibility shims; unreadable scripts refuse, never drop data — v2.0.0 (DATA-01, DATA-02)
- ✓ Studio sound import auto-crops to the visible timeline window — v2.0.0 QUICK-01 (UAT 2026-11-02)
- ✓ Edit Rail is reachable for a selected/double-clicked Key Rail and converts it to a provenance-free Standard cycle (cycle count + Infinity, prefill 1, cancel is a no-op, one undo restores the Key Rail) — v2.0.1 Phase 58 (RAIL-01..05)
- ✓ Single-key drag works on Motion/Static/Reveal loop clips under Law A (exactly one independent cycle); shared linked cycles keep D-11 and never move silently — v2.0.1 Phase 58 (RAIL-06/07)
- ✓ Studio timeline ships the approved v7 rail interface (types, cells, geometry, header accent, blue playhead); no motion channels — v2.0.1 quick 261104-bop (VIS-01..08)
- ✓ Any rail animates — Standard, Motion, Static, Reveal and bare Key Rails take independent Motion keys with no conversion and no cycle value; Motion keys never touch drawing keys — v2.1.0 Phase 59 (MOTN-01..03)
- ✓ Motion channels open on demand one at a time (Position grouped, Scale, Rotation, Opacity), rail-local time survives moving/repeating the rail, repeat holds at the last key — v2.1.0 Phase 59 (MOTN-04..06)
- ✓ One compositor transform per track per frame: integer content raster, fractional transform, seeded Wiggle deterministic at export; edit view, Play and export agree — v2.1.0 Phase 59 (MOTN-07..10, REL-04)
- ✓ Three independent selection scopes (rail / drawing key / motion key) and save→close→reopen round-trips byte-identically with per-operation undo/redo — v2.1.0 Phase 59 (MOTN-11/12, REL-02)
- ✓ Motion joins the canonical revision; sampled values never enter the flattened cache key; no new runtime dependencies — v2.1.0 Phase 59 (REL-01/03)
- ✓ v7 Motion chrome ships: coloured chevron / grey minus, 18px lanes, 6×6 keys, rounded selected outline, one open block at a time, aligned header while scrolling — v2.1.0 Phase 59 (MUI-01..06)
- ✓ Cmd/Ctrl+wheel zooms the Studio timeline's frame density with the frame under the cursor fixed, and the pill offers minus / percent / plus / 100% reset over 0.25×–4× — v2.1.0 Phase 60 (ZOOM-01/02)
- ✓ Row, lane and cell heights never move with zoom; every frame→pixel consumer (playhead, ruler, hit-testing, drag, scrub, selection, paste, sound stains, rails) reads one pitch authority with no local `× 18` — v2.1.0 Phase 60 (ZOOM-03/05)
- ✓ The timeline density is a UI preference remembered per paint layer across Studio reopen, never written to the document, schema, project persistence or export — v2.1.0 Phase 60 (ZOOM-04)
- ✓ A vector pen is a fifth rail entry; it draws a stroke from corner and smooth anchors, commits on Enter and cancels on Escape, bakes onto the live sheet, and refuses honestly under Script Off — v2.1.0 Phase 61 (VEC-01)
- ✓ The path is fully editable — anchor drag, coupled-handle drag, handle break, insert, delete, multi-select — with the drag captured so a release outside the overlay still commits, and shortcuts standing down while a text field has focus — v2.1.0 Phase 61 (VEC-02)
- ✓ Stroke width varies per vertex through a sparse anchor width factor (exposed as "Vertex size") interpolated along the spine; absent is 1.0 and uniform stores nothing — v2.1.0 Phase 61 (VEC-03)
- ✓ Brush id and base colour are stroke-level, and per-vertex colour is supported as a sparse anchor `color?` carried through AQTL v2, the `.mce` (TS + Rust) and the engine; there is no per-vertex brush and no second size channel — v2.1.0 Phase 61 (VEC-04, revised 2026-11-12)
- ✓ A wireframe toggle shows strokes and paths without render and serves as the drag-time performance mode; while it is ON nothing is captured, reset, re-baked or persisted — v2.1.0 Phase 61 (VEC-05)
- ✓ Vector strokes persist in the `.mce` in both languages, survive reopen including curve mode, export as previewed, and replay deterministically (same script ⇒ same pixels) — v2.1.0 Phase 61 (VEC-06)
- ✓ Every vector path operation is exactly one undo entry and undo/redo re-applies it — v2.1.0 Phase 61 (VEC-07)
- ✓ A painted Brush/Water/Pen stroke enters curve mode with anchors fitted lazily on entry from its own recorded samples, and leaves without a gesture writes nothing — v2.1.0 Phase 62 (CRV-01)
- ✓ An anchor/handle edit commits as one ledger entry that converts the stroke to a vector path and re-bakes from the recovered pre-script base, preserving sample count, wet lifetime and the recorded pressure profile — v2.1.0 Phase 62 (CRV-02)
- ✓ Every Loop Clip occurrence of an edited stroke repaints from the one source-scoped cache entry; no per-occurrence key, script or cache entry is materialized — v2.1.0 Phase 62 (CRV-03)
- ✓ Undo during an in-flight path-edit bake cancels the apply and restores the exact pre-edit shape with no ledger entry; redo does not resurrect it — v2.1.0 Phase 62 (CRV-04)
- ✓ An imported PNG/JPG becomes the actual brush tip — a 512×512 mask in the machine-level user texture library derived by one pinned two-branch rule (alpha when any alpha < 250, else luminance with polarity from the mean), with 64 MB / 64 MP pre-decode caps and corrupt-header refusal without a crash — v2.2.0 Phase 63 (TIP-01/03/04)
- ✓ `buildBrushForStroke` is the single tip mapping shared by live paint, bake and replay — a custom tip builds from `CUSTOM_BASE` with its derived mask, so a stroke rasters identically live and baked — v2.2.0 Phase 63 (TIP-05)
- ✓ The machine-level texture library is imported-only and content-addressed (`~/.config/efx-motion/brushes/<sha256>.webp` + `catalog.json`), scanned at app start before the first render; a missing, corrupt or non-512×512 texture degrades to an unavailable tip with the neutral round fallback and never a crash — v2.2.0 Phase 63 (TIP-02/06..17, superseded by quick 261116-inu: the `.mce` `brushPack` carrier, per-project mask assets and the three built-ins are removed)
- ✓ A roto script carries only the texture id and per-stroke rotation (metadata-only); every recorded stroke snapshots its rotation — AQTL v4 carries `engine.textureId` per stroke, v3 readable, v1/v2 refused — v2.2.0 Phase 63 (TIP-14, superseded form)
- ✓ Opening a project replaces — never appends to — the tip catalog and mask registry; a refused snapshot restore latches and withholds routine saves until a successful commit — v2.2.0 Phase 63 (TIP-17 + gaps 63-16/63-17 closed)
- ✓ Viscosity is an additive 0..100 global applied at exactly two engine sites — raises dissipation and suppresses spread (`0.12 × (1 − v·0.9)`), snapshotted per stroke; at the neutral default a project renders bit-identically and a settled stroke is never re-processed — v2.2.0 Phase 64 (MED-01..06)
- ✓ Medium records are plain serializable data; a fresh session selects `watercolor` with today's defaults; selecting a medium applies its params in one store write, recorded strokes keep their own snapshot, and the medium id is advisory (later reshaped to two media by quick 261124-iq9) — v2.2.0 Phase 64 (MED-07..13)
- ✓ A document-resolution half-float paint-thickness channel deposits through each dab's own tip and accumulates; the composite lights its gradient as an emboss against a document Light (azimuth/elevation/intensity) that is a render parameter — never stored in paint, persisted optionally in both `.mce` languages, part of the cache fingerprint, captured in the engine snapshot for undo — v2.2.0 Phase 64 (MED-14..18; the Play-Script dialog consume bake keeps the engine default light as the declared 64-07 deferral, MED-17 partial)
- ✓ `Body` (0..100, bag-only, default 0) gives order — on non-bristle responses a covering dab erodes settled pigment and thickness under its own tip before depositing (full core, partial edges), undo restores both, and at 0 no cover pass runs; the bristle responses keep their Body-independent delivery law — v2.2.0 Phase 64 (MED-19..25, amended 2026-11-22)
- ✓ Brush responses carry a compile-time `group`; the library renders one section per group in fixed order and picking a response applies the group's medium in exactly one write only when the group changes; 15 existing responses classified and 8 new ones shipped — v2.2.0 Phase 64 (MED-26..31)
- ✓ Kubelka-Munk scattering `S` rides the existing `inkB.a`/`fixedB.a` channels with `Body` deriving it — broadband composite, `S = 0` bit-identical (`SCATTER_EPSILON = 1e-3`), white-gouache retired; replay determinism and export parity hold under the named darkness-only alpha law (`visible alpha = 1 − min(RGB)`) — v2.2.0 Phase 64 (MED-32..38)
- ✓ Acrylic bristle deposit (Spike 002): deterministic per-bristle reservoirs and a 5-nearest gather, Body-modulated cover, `Feather`/`pickup`/`refill` globals, a document-sized last-touch `R32F` pair driving wet pickup, and a pinned paper seed; every non-bristle response stays byte-identical — v2.2.0 Phase 64 (extension 64-21..64-24)
- ✓ Placement: the source is placed with the existing reference tools — move, resize, rotate (handles), transparency (overlay opacity) — and the ghost matches the stamped result, preview = render pinned in normalized target-space coordinates — v2.2.1 Phase 66 (PROJ-03)
- ✓ Paint: the Photo Reference modal's Paint button stamps the placed image into the current track's current key image, honoring the transform, the overlay opacity and the image alpha; the target is always the current real key of the active track, disabled with a visible native title when unavailable — v2.2.1 Phase 66 (PROJ-04, PROJ-06)
- ✓ Repeat: after a Paint the placement stays usable — move it and Paint again, or pick another image; projections accumulate on the same key — v2.2.1 Phase 66 (PROJ-05)
- ✓ Composite law: source-over at the key's resolution — `alpha = source alpha × overlay opacity`, straight (non-premultiplied) alpha, transparent texels leave the key pixels untouched; same source bytes + transform + opacity ⇒ identical pixels — v2.2.1 Phase 66 (PROJ-07)
- ✓ No brush path: the image is never a brush tip or stroke tool — no engine dab/deposit, no tip changes, no RGBA tip management — v2.2.1 Phase 66 (PROJ-12)

### Active

**v2.2.1 Image Projection (Reference Overlay) & Megascans Decals (PATCH) — in progress (Phases 65–68).** The Studio reference overlay places an image (PNG/JPEG, or a Quixel Megascans decal pack converted on import into its Specular/Glossiness PBR set), a Paint button stamps it into the current track's current key (repeatable), and the Quixel height feeds the relief map mixed with the document paper texture. Requirements live in `.planning/REQUIREMENTS.md` (PROJ-01..13).

**v2.3.0 Studio API/MCP (MINOR) — planned.** Expose the shipped Studio model through an external API/MCP surface, designed against the model v2.2.0 finalises. Requirements will be defined by `/gsd-new-milestone` (fresh `.planning/REQUIREMENTS.md` for v2.3.0).

**Carried forward (not scheduled):**
- [ ] Decide gap-entry active-sequence semantics on scrub (52.3 review WR-01) and overlapping-fx export ownership (52.3 review WR-03) — design questions, follow-up candidates
- [ ] Future physics-paint integration contract must define typed transport/cache messages without implementing editor runtime integration — v0.8.0 follow-up (was earmarked for a Phase 37 that became multi-select Roto keys)
- [ ] The failed headless adapter approach remains excluded; physics paint must preserve interactive incremental simulation behavior — v0.8.0
- [ ] Delete the dead `efx-spectral` path (package + workspace dependency + `engine/deposit.ts` import; only tests call it) — optional cleanup, no behavior change — v2.0.0 audit
- [ ] Dual paper-fingerprint drift: `aquarelleBake` exports `aquarellePaperCacheFingerprint` while the app re-derives the paper term in `useRotoFramePersistenceCoordinator.ts:280` — v2.0.0 audit
- [ ] Frame fade (compositing/export cumulative-frame crossfade, separate from opacity) — idea only, not scheduled — todo 261024-frame-fade-compositing

## Current Milestone: v2.2.1 Image Projection (Reference Overlay) & Megascans Decals (PATCH) — In progress

**Goal:** Stamp a full-colour image into the current key of the current track from Studio's reference-mode placement surface — place it with the existing reference tools, a Paint button stamps it, repeatable — with Quixel Megascans decal packs converted on import into their PBR decal set and the decal's height feeding the relief map mixed with the document paper texture.

**Target features:**

- **Import.** Pick/import a PNG or JPEG image as the reference source through the existing picker (alpha honored when RGBA). A Quixel decal pack (`<id>.json` + maps) is converted on import into its PBR decal set — Specular/Glossiness: Diffuse (`basecolor`), Specular, Glossiness (`gloss`), Opacity (alpha), AO, Normal — honouring the JSON `colorSpace` per map and the OpenGL (green-up) normal convention; deterministic, pure, re-runnable; imported into the project image library.
- **Place.** Place the source with the existing reference tools: move, resize, rotate (handles), transparency (overlay opacity). Preview = render: the ghost shows exactly what Paint will stamp. A Paint button in the modal stamps the placed image into the current track's current key image, honoring the transform, the overlay opacity and the image alpha.
- **Repeat.** After a Paint the placement stays usable: move it and Paint again, or pick another image — projections accumulate on the same key. Always the current track and the current key (the selected real key of the active track); disabled with a visible reason when there is no current key.
- **Laws.** Source-over at the key's resolution: `alpha = source alpha × overlay opacity`, straight (non-premultiplied) alpha, transparent texels leave the key pixels untouched; same source bytes + transform + opacity ⇒ identical pixels. Each Paint is one discrete undoable edit; undo restores the key image exactly. The key's sheet signature/cache invalidates on Paint; the source stays a project library asset; no brush path, no engine dab/deposit, no tip changes.
- **Relief.** The decal's height (`bump` or `displacement`) feeds the relief map, mixed with the document's paper texture (`uPaper.g`) so the existing Light/emboss shades decal relief and paper grain together; depth 0 leaves the relief field untouched (exact neutral).

**Source of truth:** `SPECS/v2.2.1/image-projection-decals.md` (index `SPECS/v2.2.1/README.md`), requirements PROJ-01..13. The spec is frozen once discuss engages; its §5 design questions stay open for discuss/planning.

**Constraints carried into this milestone:** preview = render (ghost and stamp share one transform mapping) · exact neutrality (no Paint: the key image is byte-identical to the baseline) · relief neutral · determinism (same source bytes + transform + opacity ⇒ identical pixels) · straight (non-premultiplied) alpha is the contract · undo restores the key image exactly · recover the durable base before every script mutation (parity-cache law) · Preact signals only, no `useState`; `vitest run` never watch; do not start the dev server · chunk budget 2 MB — new UI/decoder modules ride the Studio lazy boundary · Rust model in the same change when a manifest key is added.

**Out of scope:** spec §6 — no brush/tip involvement (no engine dab/deposit, no RGBA tip management, no `deriveMask`/tip-import change); no PBR shading of the converted Specular/Gloss/Normal/AO maps (the relief is the one shading input; normal/gloss/spec are carried, not lit); no image bytes in scripts; no tiling; no animated/moving projections; no live/streaming decal layer; no new document render target beyond the key image; no `.mce` schema break (additive only; Rust `MceProject` mirrored in the same change if a field is added); no multi-key / multi-track projection in one action.

## Next Milestone: v2.3.0 Studio API/MCP (MINOR) — Planned

**Goal:** Expose the shipped Studio model through an external API/MCP surface, designed against the model v2.2.0 finalises.

- [ ] **Phase 69: Studio API/MCP** — An external API/MCP surface drives the Studio from outside the app on the shipped model

Requirements will be defined by `/gsd-new-milestone` (fresh `.planning/REQUIREMENTS.md`).

## Latest Milestone: v2.2.0 Brush Tips & Medium Engine (MINOR) — Shipped 2026-12-14

2 phases (63–64), 48 executed plans (+7 retired, 64-32..64-38), 1,342 commits over 30 days (2026-11-14 → 2026-12-14), plus a large in-milestone quick arc (86 quick directories). Audit verdict `tech_debt`: 55/55 requirements satisfied (17 TIP + 38 MED; MED-17 is a documented partial under the declared 64-07 deferral), 2/2 phases verified `passed` (Phase 63 27/27 · Phase 64 206/206 re-verified after the 2026-11-22 amendments), integration 54/55, flows 6/7, 0 blocking gaps; four recorded deferred items (MED-17/64-07 Play-Script dialog bake light, WR-03 stale probe baselines, IN-06 dead seed path, 64-14 white-over-blue drift). Closeout `override_closeout`: 17 artifact items acknowledged (13 deferred + 4 resolved by repairing SUMMARY frontmatter), 130 carried forward from prior closes; both phases flagged stale by the projection after post-verification quicks and re-verified by the 2026-12-14 audit. **Shipped shape:** the brush tip became a real imported stamp — a 512×512 mask in the machine-level user texture library (`~/.config/efx-motion/brushes/`), imported-only (quick 261116-inu removed the `.mce` carrier, per-project assets and the three built-ins), per-stroke `textureId` in AQTL v4; paint gained weight — Viscosity at two engine sites, Medium records (reshaped to two media by 261124-iq9), a document-resolution R16F thickness field lit as an emboss against a document Light held in the cache fingerprint, the `Body` order term with the Spike 001 coverage composite, Kubelka-Munk scattering in `inkB.a`/`fixedB.a`, medium-grouped brushes, and the Spike 002 per-bristle acrylic deposit (reservoirs, 5-nearest gather, last-touch wet gate, Feather/pickup/refill, pinned paper seed). Bit-identity held at every neutral (`S = 0`, `emboss = 0`, `Body = 0`, viscosity default, `Feather = 0`, non-bristle responses). Release state: version 2.2.0 on all five surfaces; `v2.2.0` tag (`ceed88099`) and signed/notarized GitHub **Latest** published 2026-12-14, downloaded-artifact verification PASS. See `.planning/MILESTONES.md`, `milestones/v2.2.0-ROADMAP.md`, `reports/MILESTONE_SUMMARY-v2.2.0.md` and `v2.2.0-MILESTONE-AUDIT.md`.

**Goal:** Make the brush tip a real stamp — an imported image becomes the real brush tip — then give paint named Mediums, real thickness, order and scattering so it can read denser, heavier and genuinely opaque, and group the brushes by medium.

**Target features:**

- **Phase 63 — Brush Tip Pipeline.** Shipped 2026-11-17 (17 plans; UAT 10 rows — 9 pass plus the one issue G-63-5 closed by plan 63-15; verification 27/27). An imported PNG/JPG becomes a 512×512 mask in the machine-level user texture library (superseded by quick 261116-inu, UAT-approved 2026-11-16: imported-only, content-addressed `brushes/<sha256>.webp`, `.mce` brushPack removed, built-ins deleted); `buildBrushForStroke` is the one live/bake mapping; per-stroke `textureId` + rotation travel through AQTL v4; the withheld-save latch hardens refused snapshot restores.
- **Phase 64 — Medium Engine.** Shipped 2026-11-22 (31 executed plans + 7 retired, UAT 14/14, verification 206/206 re-verified). Viscosity, Medium records, the R16F thickness field + emboss + document Light, `Body` order + coverage composite (Spike 001), Kubelka-Munk scattering, brush groups, and the acrylic bristle deposit (Spike 002: per-bristle reservoirs, 5-nearest gather, last-touch wet gate). Thirteen contract amendments recorded in `64-CONTRACT-AMENDMENTS.md`; waves 3–8 retired by the artist's 2026-11-22 ruling.

**Source of truth:** `SPECS/v2.2.0-brush-tips/` (specs 01–02) and `SPECS/v2.2.0-medium-engine/` (specs 03–08), amended by `63-CONTEXT.md`, `64-CONTEXT.md` and `64-CONTRACT-AMENDMENTS.md`; the milestone audit is `v2.2.0-MILESTONE-AUDIT.md`.

**Constraints carried into this milestone:** every new `.mce` field declared in BOTH TS and Rust under the field-diff pin; replay determinism (same stroke ⇒ same raster live, bake and replay) is the acceptance bar for every new term; bit-identity is a numeric contract at every neutral; the light is a render parameter that enters the cache fingerprint; no alpha compositing, no second engine or module, no new runtime dependencies.

## Previous Milestone: v2.1.0 Rail Motion, Timeline Zoom, Vector Painting & Curve Editing (MINOR) — Shipped 2026-11-14

4 phases (59–62), 67 plans, 796 commits over 9 days (2026-11-05 → 2026-11-14). Audit verdict `tech_debt`: 38/38 requirements met or accepted (37/38 as written; MOTN-12 undo half accepted as a deviation), 4/4 phases verified (109/109 must-haves), integration 37/38 seams and 4/5 flows (the exception is MOTN-12). Closeout `override_closeout`: 5 artifact items acknowledged, 130 carried forward from prior closes; quick-task archival skipped by choice. **Shipped shape:** any rail — Standard, Motion, Static, Reveal or bare Key Rail — animates through independent Motion keys (Position grouped/split, Scale, Rotation unbounded, Opacity) evaluated in rail-local time with Hold/Ease/seeded Wiggle and applied once at the compositor; the v7 channel lanes (18px, header cluster, 6×6 keys, rounded selected-rail outline) are live. Timeline zoom runs 0.25×–4× from one pitch authority with fixed vertical geometry and per-layer memory. `pen-tool` draws vector strokes with per-vertex size and sparse per-vertex colour, spline curve editing, per-stroke style, wireframe preview, AQTL v2 persistence and export parity. A painted stroke converts one-way to a curve on its first anchor/handle edit, re-baking from its recovered pre-script base across every Loop Clip occurrence. No new runtime dependencies. Release state: version 2.1.0 in `app/package.json` and `app/src-tauri/Cargo.toml`; final `v2.1.0` tag and publish remain a user action (audit-before-publish rule). See `.planning/MILESTONES.md`, `milestones/v2.1.0-ROADMAP.md` and `reports/MILESTONE_SUMMARY-v2.1.0.md`.

**Goal:** Turn every rail into an animatable object — independent Motion keys driving a compositor-level transform — then add frame-density timeline zoom, a vector painting tool, and painted-stroke curve editing.

**Target features:**

- **Phase 59 — Rail motion + v7 interface.** Motion keys are independent of drawing keys; three selection scopes (rail / drawing key / motion key); channels opened on demand one at a time — Position (two modes: grouped whole-position, or split X + Y as in Maya/Softimage), Scale, Rotation, Opacity; rail-local time with repeat = hold or fit-to-span; transform applied at the compositor (1 raster per track per frame, content cycles while motion continues, no re-bake); seeded wiggle deterministic at export; v7 chrome (18px lanes, header chevron minus/right/down, lane-header nav cluster, 6×6 Motion keys, rounded selected-rail outline). Gates A–D are answered in the phase plan. **Any rail animates** — Standard, Motion, Static, Reveal, and bare Key Rails — with no cycle value required or changed.
- **Phase 60 — Studio timeline horizontal zoom.** Frame density only (row, lane and cell heights stay fixed); Cmd/Ctrl+wheel plus a zoom pill (minus / percent / plus / 100% reset); 0.25×–4×, with the density remembered per paint layer as a UI preference — no document/schema/export change. **Shipped 2026-11-09** (UAT 5/5).
- **Phase 61 — Vector painting tool.** `pen-tool` / `spline-pointer`, per-vertex paint properties, curve-type choice, wireframe preview. **Shipped 2026-11-12** (31 plans; UAT 21/21, verification 19/19 passed). VEC-04 was revised mid-phase by the user: per-vertex colour is supported and the former "width is the only per-vertex property" law is superseded.
- **Phase 62 — Painted script/stroke curve editing.** **Shipped 2026-11-14** (5 plans; UAT 10/10, verification 49/49 must-haves passed, full suite 9,221 green). A painted stroke converts to a Phase 61 vector path on its first anchor/handle edit — one-way, one ledger entry — and the re-bake reaches every Loop Clip occurrence from one source-scoped cache identity.

**Out of scope:** Studio API/MCP → its own v2.3.0 milestone (Phase 65), designed against the shipped v2.2.0 model. Seconds/frames equivalence and Studio canvas zoom shipped in v2.0.1 (261105-cgl, 261104-uyv).

**Source of truth:** `SPECS/v2.1.0-motion-channels/` — `CONTEXT.md` is the model/intent authority, `README.md` the motion-lane UI contract, `MOTION-CHANNELS.tsx` / `motion-channels.css` the surface reference. Chrome authority is v7 (`VjszJ`); the v3 frame (`w3YrPL`) supplies only the animation model; v2 chrome (20px lanes, orange selection, Animate dropdown) is superseded and must not ship.

**Constraints carried into this milestone:** `.mce` gains motion persistence, so every new field is declared in BOTH TS and Rust under the field-diff pin; `PhysicPaintRotoScriptMotionSettings` (script-motion wiggle, 261030-ey9) is a different system and must not be merged with Motion channels; the paint time law (60 Hz integer tick grid, deterministic replay) still applies.

## Previous Milestone: v2.0.1 Rail Editing & v7 Timeline Rails (PATCH) — Shipped 2026-11-05

1 phase (58, 10 plans) plus 5 in-milestone quicks (l0i, bop, p9i, raf, sk3), 248 commits over 3 days (2026-11-03 → 2026-11-05). Audit verdict `tech_debt`: 15/15 requirements (RAIL-01..07, VIS-01..08), 1/1 phase, 14/14 integration links, 7/7 E2E flows, 0 gaps; the remaining items are accepted debt. Closeout `override_closeout` (Phase 58 reported `passed` 57/57, then the post-verification quicks changed source, so the verifier digest is stale; one quick acknowledged with its live native UAT rows unconfirmed). **Shipped shape:** the approved v7 rail interface is live on the real Studio timeline — four rail types (Standard green, Motion orange, Static violet, Reveal azure; selected bright, every other rail dim), 16×22 r3 cells on the 18px pitch, a 4 px rounded rail pill at the row top, cycle-parity grays with a rail-colour dot, dark surfaces, the blue `#2868FC` playhead, a header accent plus an inert motion slot, and no orange anywhere. Rail editing: Key Rail → Standard cycle through the existing Edit Rail flow, Law A single-key drag on Motion/Static/Reveal rails, and + Key or paint dissolving a rail into one contiguous segment behind a one-shot Convert/New-rail prompt. No `.mce` schema, document, store, or persistence change. Published as signed/notarized GitHub **Latest** (tag `v2.0.1` → `49b5f7e57`, DMG SHA-256 `3413b701…fffbad`) on 2026-11-05. See `.planning/MILESTONES.md` and `milestones/v2.0.1-ROADMAP.md`.

**Architecture invariants (do not violate):** ONE active paint engine and ONE active module ship (Water color); the Studio script law is shared (record → play physics → WebP bake → cache) while engine AND UI stay isolated per paint · script shape = shared Studio envelope + per-engine stroke payload, fail-closed Apply across engines · brush-pack snapshot travels in `.mce` (deliberate exception to the 52.2 refs-only law) · paper is baked into the watercolor sheet and is not composited through `paperPass` · time = fixed tick grid (60 Hz), integer ticks, never raw ms · determinism: same script ⇒ same pixels, seeded per stroke (FNV-1a traceSeed), no `Math.random()` in deposit or sim path.

**Semver law (from 2026-10-14):** MAJOR = new product shape / accepted break · MINOR = module or major feature · PATCH = debt.

**Release:** `efx-motion-release` at close, hard rules 10–11 (audit BEFORE tag/publish).

## Previous Milestone: v2.0.0 Multi-Module Paint Workstation (MAJOR) — Shipped 2026-11-02

3 phases (54-56, Phase 57 retired), 26 plans, 1,054 commits over 20 days. Audit verdict `tech_debt`: 31/38 requirements satisfied as written + 7 accepted supersessions, 0 partial, 0 open gaps; phases 54/55/56 verified. Closeout `override_closeout` (phases 54/55 verification stale from the release version bump, no source drift; 3 artifacts acknowledged, 5 quick frontmatters repaired). **Shipped shape:** the module switcher and the Krita placeholder were removed pre-publish (261102-iv5) — the product is a single Water color workstation; brushes are preset-only; paper is baked into the sheet; `efx-spectral` is retired from the production path. Published as signed/notarized GitHub **Latest** (tag `v2.0.0` → `b373433`) on 2026-11-02. See `.planning/MILESTONES.md` and `milestones/v2.0.0-ROADMAP.md`.

## Previous Milestone: v1.0.1 Debt Patch Release (Shipped 2026-10-13)

Quicks-first PATCH milestone: 7 quicks + 1 inserted phase (53.1 frame-model fix), 100 commits over 3 days. 13/13 v1 requirements approved. Two milestone audits run; all findings closed with deterministic round-trip pins. The TS↔Rust field-diff contract test (`app/src/lib/mceFieldContract.test.ts`) now enforces the dual-language `.mce` law mechanically. Published as signed/notarized GitHub Latest (tag `v1.0.1` → `ffde6e6a`, DMG SHA256 `b6fcd11f…3058d`), downloaded-artifact verification PASS, stop-conditions 13/13 NOT ACTIVE. Closeout `override_closeout`: 5 tracking-state items acknowledged (4 quick frontmatter YAML fixes + 1 UAT row with 0 pending scenarios). See `.planning/MILESTONES.md` and `milestones/v1.0.1-ROADMAP.md`.

## Previous Milestone: v1.0.0 EFX Paint Multi-Track Frames and Reveal (Shipped 2026-10-12)

14 phases (45-53, incl. inserted 52.1-52.5), 80 plans, 1,578 commits (301 feat) over 49 days. Closeout `override_closeout`: audit verdict `gaps_found` — 65/68 requirements (Known Gaps PKG-06, BKG-09, SND-07 — all display-setter/export-mix save legs; see MILESTONES.md), 27 open artifacts acknowledged as deferred. Shipped as a signed/notarized 1.0.0 macOS release published as GitHub **Latest** on 2026-10-11 with all six REL-01 gates green and the 42-row signed-artifact UAT at 36 pass / 6 na / 0 fail. Source spec: `SPECS/milestone-v1.0.0-plan.md`. See `.planning/MILESTONES.md` and `milestones/v1.0.0-ROADMAP.md`.

## Previous Milestone: v0.9.0 PlayScript Workflow, EFX Paint Audio Preview, and macOS Identity (Shipped 2026-08-21)

12 phases (39-44, incl. inserted 43.1-43.6), 100 plans, 962 commits over 17 days. Audit verdict `passed`: 38/38 requirements satisfied, 12/12 phases verified, integration + E2E flows wired (43→44 signed-artifact boundary not dropped), Nyquist fully compliant. Shipped as a signed/notarized/stapled macOS release published as GitHub **Latest** on 2026-08-21 (ahead of the 2026-08-31 target) with all six REL-01 gates green, the 17-step packaged-app UAT approved, downloaded-artifact verification passed, and all 15 stop conditions recorded not active. See `.planning/MILESTONES.md`, `milestones/v0.9.0-MILESTONE-AUDIT.md`, and `milestones/v0.9.0-ROADMAP.md`.

## Previous Milestone: v0.8.0 Standalone Physics Paint (Shipped 2026-08-01)

21 phases (34, 35, 36, 36.1–36.15, 37, 38, 38.1), 170 plans, 1,347 commits over 54 days. Audit verdict `tech_debt`: 56/56 requirements satisfied, all integration and E2E flows wired, zero blockers; deferred items recorded in STATE.md and the milestone audit. Phase 36.2 intentionally failed/superseded. See `.planning/MILESTONES.md` and `.planning/reports/MILESTONE_SUMMARY-v0.8.0.md` for details.

## Previous Milestone: v0.7.0 Monorepo & Paint Enhancements (Shipped 2026-04-05)

2 completed phases (26, 33), 23 plans, 112 commits. Phases 27-32 failed (adapter approach abandoned — efx-physic-paint deferred to v0.8.0 as standalone window). See `.planning/MILESTONES.md` for details.

## Previous Milestone: v0.6.0 Various Enhancements (Shipped 2026-04-03)

4 phases, 14 plans over 8 days. See `.planning/MILESTONES.md` for details.

### Out of Scope

- Live camera tethering — different product category (Dragonframe owns this)
- Plugin/extension system — requires stable internal APIs; premature
- AI-powered features — distraction from core value; proven DSP for beat detection instead
- Real-time collaboration — desktop app with local files; stop-motion is typically solo/small-team
- Windows/Linux builds — macOS only; native title bar, file dialogs, macOS conventions
- Node-based compositing — layer-based approach is more intuitive for target users
- Multi-frame stroke operations — single-frame scope sufficient for current workflows
- Stroke grouping/nesting — flat list sufficient; hierarchy adds complexity without clear benefit
- Headless batch adapter replay / editor-driven renderFromStrokes / forceDryAll path — excluded after v0.7.0 failure post-mortem; physics paint preserves interactive incremental simulation
- Krita / libmypaint paint module — neither implemented nor planned; the v2.0.0 placeholder and its switcher slot were removed pre-publish (261102-iv5)
- Live engine-per-frame or per-stroke module switching — breaks determinism, script replay, and cache identity
- Per-module Studio forks (script, cache, timeline) — guarantees drift; the shared-engine invariant exists to prevent it
- Forced Dry at frame boundaries — kills the look; bloom must evolve across frames
- Live GPU fluid sim on the timeline — scrub/repeats/export read cache; nondeterministic and heavy
- Mixbox (any form) — CC BY-NC, banned project-wide
- Copying code from the watercolour oracle / inkwash — clean-room stands (the shipped engine is the vendored MIT Watercolor Playground)
- Baking rail motion into drawing keys or frame caches — breaks the v1.0 compositor law and forces re-bakes (v2.1.0)
- Persisting timeline zoom in `.mce` — session-only view state like canvas zoom (v2.1.0)
- Per-vertex brush *type* — no reference implementation; per-stroke brush is the semantic unit (v2.1.0)
- Constraining Motion keys to drawing keys — motion is independent by design (v2.1.0)
- Tip path references / user-global tip config — a project reproduces from the machine library + recorded texture ids alone (v2.2.0)
- Copying the source image into the project — only the derived 512×512 mask is stored (v2.2.0)
- Re-deriving the mask on open — the stored content-addressed artifact is authoritative (v2.2.0)
- A paint height field beyond the ONE thickness channel; a separate relief-strength control; an alpha/opacity layer for density — opacity comes from scatter, never alpha compositing (v2.2.0)
- A second import/decode path; TIF/EXR import — the PNG/JPG magic sniff stays (v2.2.0)

## Context

Shipped v2.2.0 with 1,342 commits over 30 days (2026-11-14 → 2026-12-14), 48 executed plans across 2 phases (+7 retired); the full diff was 3,350 files, +617,445/−13,637 (code-only 593 files, +163,719/−5,891), including a large in-milestone quick arc (86 quick directories). Cumulative codebase ~672k LOC TS/TSX (source ~288k + tests ~384k) and ~22.2k Rust. At close: app 492/492 files (10,431 tests) + host 78/78 tests pass; package and probe suites green; `pnpm typecheck` and `cargo check` green (release gates 2026-12-14). The dual-language `.mce` law is mechanically enforced. pnpm monorepo with app/ + packages/efx-paint-host/ + packages/efx-watercolor/ + packages/efx-spectral/ (dead path).
Tech stack: Tauri 2.11.x, Preact 11.3.0 + @preact/signals 2.12.0 (exactly one `preact` copy workspace-wide — bumped in-milestone), Motion Canvas (@efxlab v4.0.0), Vite 5, Tailwind CSS v4, pnpm workspaces, perfect-freehand, fit-curve, bezier-js, the vendored MIT Watercolor Playground engine (spectral pigment), xstate 6.0.0-beta.12 + effect 4.2.1.
Architecture: 13+ reactive signal stores, Rust image pipeline, Canvas 2D PreviewRenderer with multi-layer compositing, WebGL2 GPU blur/GLSL runtime/motion blur, the Preact-free engine-agnostic `efx-paint-host` (generic `StudioStroke<P>` / `EngineAdapter<P>`, 60 Hz integer tick grid, bounded-queue bake host, fail-closed Apply), the `efx-watercolor` engine (clean-room Float32 fluid sheet, four tools, preset brush library, 13-paper pack, WebP bake cache), a signals-backed Roto session boundary, a structural/frame-split render-path signal graph, the v1.0.0 versioned EFX Paint document (track-addressed runtime, per-track revisions and leases) with its internal multi-track timeline and deterministic compositor producing the one flattened parent raster (`getFlattenedFrame` is the sole content path for preview and export), the fixed Background track + photo/reference track + Reveal rail, the HD bytes/WebP frame runtime with a 512 MB LRU, the references-only `.mce` package with transactional multi-file save, the document sound track, an XState v6 stroke-finalization machine + Effect v4 bounded-turn flush queue (pilot, conventions in the `efx-async-orchestration` skill), and the v2.2.0 paint model: the machine-level 512×512 brush-tip texture library, the R16F paint-thickness channel with its emboss/document-light composite, the `Body` cover pass over the persistent coverage target pair, broadband Kubelka-Munk scattering, the per-bristle acrylic carrier with 5-nearest gather and the last-touch `R32F` wet gate, and medium-grouped brush responses.
Project format: `.mce` v1.0 clean break — `formatVersion` 1 (`PKG_FORMAT_VERSION`), references-only package (manifest + `layers/*.json` + `frames/*.webp`); pre-v1.0 projects rejected explicitly (no backward compat, by design). v2.0.0 added the paper display state, aquarelle brush properties, the per-engine stroke payload in the envelope, and the inline brush-pack snapshot, all declared in both TS and Rust. v2.1.0 added rail Motion channels as a conditional canonical term (byte-parity golden fixture) and vector anchors with sparse per-vertex colour and curve-mode provenance in AQTL v2 — every new field declared in both languages under the field-diff pin. v2.2.0 added the optional document `light` field and pinned paper seed (both dual-language), the per-stroke canonical keys (`viscosity`, `body`, `emboss`, `feather`, `pickup`, `refill`) riding the opaque params bag, and AQTL v4 (`engine.textureId`); the temporary `.mce` `brushPack` carrier was removed by quick 261116-inu — no `.mce` brush carrier survives.

Known technical debt:
- v2.0.1 VIS-02 token drift: `view/timelineRailDesign.ts` exports `TIMELINE_GEOMETRY.rowHeight = 30` while the stylesheet renders 31px (the UAT-approved value) — the tokens have no production consumer (tests only), so this is drift, not a render bug
- v2.0.1 VIS-04: `--cycle-border` is emitted but never consumed; cycle-parity grays are duplicated between `view/timelineRailDesign.ts:142-151` and the CSS cell matrix (`physicsPaintStudio.css` ~7922)
- v2.0.1 rail sets: a mixed key+loop rail set gives the header accent the key type (`PhysicsPaintWorkflowStrip.tsx:5153-5198`); `handleOpenRotoKeyRailCycleEdit` does not clear `railSetSelection` (low reachability — Edit is disabled at set size ≥ 2)
- v2.0.1 one-shot conversion prompt: no timeout/abort, and the surface renders only when `!pickerOpen` (`PhysicsPaintStudioView.tsx:505`), so a pending `addEmptyKey` promise stays unresolved while a picker is open — latent, never observed as a break
- v2.0.1 quick 261105-p9i live native UAT rows unconfirmed (dissolve after a scripted Motion/Static/Reveal rail); code landed in `8bf0ab4ed` / `715c9c155` and audit-verified
- v2.1.0 MOTN-12 accepted deviation: Motion-only operations (Animate, add/remove Motion key, value, easing, wiggle, lane drag) are absent from the Studio undo ledger, so Cmd+Z is a no-op after them; accepted 2026-11-14 because the operation is non-destructive and the channel can be removed explicitly. Follow-up candidate: route motion-only commits through the physical-edit coordinator
- v2.1.0 Phase 59 review: WR-01 canonical ordering assumes ASCII rail/key ids (fail-closed at the hash gate); WR-02 cross-track Loop Clip materialized sources sit outside the paste extent model; WR-07 the Motion sheet's "All" easing button commits twice in property mode
- v2.1.0 Phase 60 review: WR-02 three pointer→frame projections omit the 6px content gutter (pre-existing origin bias); IN-01..IN-10 playhead/ruler half-cell divergence, ruler overhang and dead exports; ROADMAP SC2/SC5 still say "Fit"/"session-only" while REQUIREMENTS.md is authoritative
- v2.1.0 Phase 61 review: WR-01 the paint-control seam is fire-and-forget, so refused selection edits silently diverge the live control; WR-02 the orphan-focus window key route lacks a floating-surface guard; WR-03 addKey claims the in-flight latch after the blank-build await; WR-04 the curve-mode failure branch discards the restore result (CR-01 was fixed by 261112-hfk)
- v2.1.0 Phase 62 review: WR-02 conversion drops recorded stylus tilt (accepted for v1); WR-03 busy gates re-read after await; WR-04 both cancelled-bake undo replays are refused silently; IN-01..IN-03 dead lift-vector label, band doc mismatch, `resetForStudioOpen` omits the curve session
- v2.1.0 integration warnings (non-blocking): the canvas painted entrance writes stroke selection before the async entrance can refuse; Studio redo lacks the in-flight-bake cancel/settle guard undo has (fails closed, unpinned)
- v2.2.0 audit deferred items: MED-17 partial — the Play-Script dialog consume bake (`bakeAquarelleScript`) renders with `DEFAULT_LIGHT` (declared 64-07 deferral); WR-03 — 17 committed probe baselines are expected-red by design (five MISSING reference fields, stale digests; the re-capture authority 64-36 was retired); IN-06 — dead seed path (`seedAquarelleEngine`, adapter injected engine/clock seam) not removed; 64-14 — white-over-blue criterion-1 drift (0.88 vs 0 bar) recorded as a model-consistency question
- v2.2.0 retired: waves 3–8 (plans 64-32..64-38) closed as obsolete by the artist's 2026-11-22 ruling — kept in `deferred/` as historical record, not to be revived without a new ruling
- v2.2.0 Phase 63 info-level debt: stale supersession prose in ROADMAP SC2 / 63-UAT rows 2/3/4/6; stale 192×192 / per-project mask comments across ipc.ts, types/physicPaint.ts, physicPaintBridge.ts, efxPaintPersistence.ts, project_io.rs; dead IPC wrappers (Rust commands still registered); dead short-body fallback in studioScriptSnapshotCodec.ts (WR-14); 63-REVIEW-DISPOSITION rows still marked open though fixed; accepted residual — short textured strokes can differ slightly live vs replay (tick sampling)
- v2.2.0 resolved post-phase: 64-17 physicPaintBridge.test.ts load-sensitive full-suite flake fixed by quick 261202-gwp (2026-12-02)
- `paperPass` CR-01 partial-alpha wash — waived (WINDOWS #79); the GPU rewrite was attempted and reverted
- Dual paper fingerprint: `aquarelleBake` exports `aquarellePaperCacheFingerprint` while the app re-derives the paper term in `useRotoFramePersistenceCoordinator.ts:280` — drift risk — v2.0.0
- Dead `efx-spectral` path: package + workspace dependency + `engine/deposit.ts` import (only tests call it) — optional deletion, no behavior change — v2.0.0
- Open review advisories from Phase 54 (CR-01/CR-02, WR-01..07, IN-01..04) and Phase 55 (WR-01/WR-02, IN-01..03) — pre-existing, dispositioned open
- Unreferenced `preact@11.0.1/11.0.2` virtual-store residue; the resolved copy is 11.1.1
- Phase 56 SUMMARY frontmatter omits `requirements-completed` for PAPER-01..04 and SPEC-01..05 (the bodies carry the claims; 56-VERIFICATION.md has no requirements table) — v2.0.0 audit
- WINDOWS.md ledger frontmatter counts disagree with entries — `windows append` refuses every write; needs a recount-repair pass — 52.2 deferred
- Orphan package files: deleted keys/layers never remove `frames/<layerId>/<keyId>.webp` / `layers/<layerId>.json` (token diff is add-only, no GC owner) — 52.2 deferred
- Two call sites still hand the package DIRECTORY to `projectStore.openProject` (`shortcuts.ts:95`, `WelcomeScreen.tsx:168`) → EISDIR on Cmd+O / welcome Open — 52.2 deferred, needs owner
- `paintStore` ↔ `projectStore` circular-import init-order failure in `PhysicsPaintStudioView.test.ts` (collect-phase) — 52.5 deferred
- `'move'` missing from the `ToolType` union (3 pre-existing typecheck errors) — 52.5 deferred
- Hide/solo truth table duplicated: `efxPaintHideSolo.ts` (compositor/export) vs `previewRenderer.ts` (Studio) — logic-identical today, no shared import — v1.0.0 audit
- `main.test.ts` unhandled rejection in full suite (`__TAURI_INTERNALS__.invoke` at cold-start drain) — 52.2 deferred, no scheduled owner
- S key shortcut lacks isPaintEditMode() guard (low severity) — from v0.6.0
- 2 medium-severity export edge cases (content-overlay image preload, FX generator frame offset) — carried from v0.2.0
- Coalescing API partially resolved (motion path drag uses startCoalescing/stopCoalescing) — most UI interactions still unwired (carried from v0.1.0)
- canUndo/canRedo signals exported but no UI consumes them for button disabling — carried from v0.1.0
- 3 pre-existing audioWaveform test failures (unrelated to v0.6.0 work)
- Roto cache footprint measurement/compression deferred (PNG alpha encoding exists) — v0.8.0
- Deterministic physical-resolver regression coverage authorized as follow-up test plan — v0.8.0 Phase 36.14
- Legacy source/display model still feeds useRotoTimelineActions.getModel (inert dual-model seam); legacy optional fallbacks in rotoOnionPreview/applyCanvas/deleteRotoFrame — v0.8.0
- Dead playScriptMarkers field (no producer) and misleading physicPaintPlayScriptBridge.test.ts filename — v0.8.0 integration check I-01/I-02
- macOS Developer ID credentialed signed release — RESOLVED (v0.9.0, re-run for 1.0.0 in Phase 53)
- Phase 43.1 DF-01..04 deferred (non-blocking persistence/security hardening; NEW_SCOPE_FROM_VERIFIER) — cross-resource save transaction, directory sync on cache publication, provenance-only Loop Clip no-op, postMessage origin authentication — v0.9.0
- Release-script warnings (frozen, pre-existing): `codesign --entitlements :-` deprecation and ~21 GB worktree preflight walk — v0.9.0 Phase 44 (WR-01/WR-02)
- Spec-vs-implementation divergences recorded (judged against shipped): truncation label French-spec vs English shipped; chunk budget spec-1100 vs shipped-1120 — v0.9.0 Phase 44 (D-09)

## Constraints

- **Platform:** macOS only — native title bar, file dialogs, macOS conventions
- **Framework:** Tauri 2.11 (Rust backend) + Preact 11.3 (not React) + Preact Signals 2.12 (not Redux/MobX); exactly one `preact` copy workspace-wide
- **Paint time law:** fixed integer tick grid at 60 Hz — never raw milliseconds — and deterministic replay (same script ⇒ same pixels)
- **`.mce` dual-language law:** every new persisted field is declared in BOTH the TypeScript model and the Rust struct, pinned mechanically by the field-diff contract test and byte-parity golden fixtures
- **Paint bit-identity contract:** `S = 0`, `emboss = 0`, `Body = 0`, viscosity default, `Feather = 0`, and every non-bristle response stay byte-identical — proven with pixel-buffer comparisons, never assumed; replay determinism (same stroke ⇒ same raster live, bake and replay) is the acceptance bar for every new term
- **No new runtime dependencies:** v2.1.0 and v2.2.0 shipped without adding any (v2.2.0 bumped pins in place: preact 11.3.0, @preact/signals 2.12.0, xstate 6.0.0-beta.12, effect 4.2.1)
- **Package manager:** pnpm
- **Rendering:** Canvas 2D PreviewRenderer for compositing; WebGL2 GPU blur (glBlur.ts) with CPU StackBlur fallback; @efxlab/motion-canvas-* v4.0.0 for player embedding
- **Styling:** Tailwind CSS v4 + custom components — no heavy UI libraries
- **Performance:** Preview must play smoothly at 15/24 fps
- **Min resolution:** 1280x720 window minimum

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Reference Paint is a pure raster composite — `composeStampPixels` (source-over, straight alpha) + `renderReferenceStampPixels` at opacity 1, one opacity multiply — no brush/tip/engine path | The stamp is a key-image edit, not a stroke: PROJ-07 composite law and PROJ-12 no-brush-path | ✓ Good — UAT 7/7 approved 2026-12-17 |
| Ghost and stamp share ONE placement helper (`resolveReferenceDrawPlacement` + `drawReferencePlacement`); parity pinned in normalized target-space coordinates | T-66-09: an independent mapping or sampler in the ghost would drift from the stamp and break preview = render | ✓ Good — source-string pin rejects hand-rolled translate/rotate/scale/drawImage in the ghost |
| Reference Paint availability is one ordered matrix (`resolveReferencePaintPresentation`: source → asset → cell kind → key bytes → hidden → opacity → playback → engine readiness → mutation lock); native disabled attribute + locked title only, no standing warning line | One reason authority keeps dialog and handler aligned; T-66-04/T-66-05 | ✓ Good — UAT rows 4–5 approved |
| Studio Paint handler snapshots the canonical content revision before the async decode and CAS-checks keyId + revision after encode; stale aborts "The key's script changed — nothing changed." | Async awaits let the key change between validation and commit (T-66-10/T-66-12); identity staleness must fail closed | ✓ Good — UAT row 2 approved |
| Scripted-key Paint stamps immediately with no confirmation modal; the key's script is silently purged (D-09 superseded, key-scoped — sibling keys' anchors and serials survive, durable-base markers deleted only after a true commit) | Key-scoped purge keeps sibling keys honest; the confirmation modal was superseded | ✓ Good — UAT row 6 approved |
| Reference decode failure is latched per bytes token so one failed decode never re-kicks a decode/re-render loop; "Reference image could not be decoded" reason | The render-body decode probe spun an unbounded decode/re-render loop on failure (review CR-01) | ✓ Good — UAT row 4 approved |
| Decal outputs = lossy WebP q80 (D-09 lossless superseded) | User decision 2026-12-16 (Phase 65): 4K maps ~16–24 MB → ~1–2 MB, encode ~25 s → ~1 s; alpha plane losslessly compressed (alpha_compression = 1, CR-11 fix); determinism kept | ✓ Good — Phase 65 UAT approved |
| Preact over React | 3KB bundle, fastest rendering, Signals built-in | ✓ Good — reactive stores clean, zero perf issues |
| Tailwind v4 + Custom over UI library | No heavy overhead (~500KB saved), full control over editor UI | ✓ Good — dark theme with 28+ CSS variables |
| pnpm as package manager | User preference, fast installs, strict dependency resolution | ✓ Good — overrides fixed Motion Canvas workspace:* bug |
| Canvas 2D PreviewRenderer over Motion Canvas generators | Direct compositing control, simpler layer model | ✓ Good — clean multi-layer rendering with blend modes |
| Custom command-pattern undo over external library | Operation-level granularity, snapshot/restore with structuredClone | ✓ Good — works across all store mutations |
| tinykeys over hotkeys-js | 650B, TypeScript-native, layout-aware | ✓ Good — all shortcuts working, ? overlay included |
| FX as timeline-level sequences | FX apply globally with temporal range, not per-layer | ✓ Good — clean separation, draggable range bars on timeline |
| SortableJS with forceFallback:true | CSS transforms bypass Tauri native HTML5 DnD interception | ✓ Good — reliable drag reorder in sidebar |
| Canvas 2D for timeline | Full control over rendering, virtualization, pointer events | ✓ Good — smooth at 100+ frames |
| .mce progressive format migration | v1→v7 without breaking old files | ✓ Good — seamless loading of any version |
| PNG sequence + video export | Downstream editing in DaVinci Resolve/Premiere Pro is the workflow | ✓ Good — FFmpeg auto-provisioned, ProRes/H.264/AV1 |
| WebGL2 GPU blur over dual CPU | Constant-cost regardless of radius/layer count | ✓ Good — replaced HQ/fast toggle with always-HQ |
| Content overlays as sequence kind | Reuses FX track pipeline with content compositing | ✓ Good — interleaves cleanly with FX on timeline |
| Polynomial cubic easing over bezier curves | Simpler math, 21 unit tests, sufficient for stop-motion | ✓ Good — smooth interpolation, no overshooting |
| Intent-driven add-layer flows | Eliminates popover dialogs, reuses ImportedView | ✓ Good — consistent UX for all layer types |
| audioStore follows sequenceStore pattern | Signals, snapshot/restore, pushAction undo — proven architecture | ✓ Good — zero friction adding 11th store |
| Onset autocorrelation for BPM detection | Accurate, fast, no external DSP dependency needed | ✓ Good — reliable detection without heavy libraries |
| GlTransition as separate type (not overloading Transition) | Clean mutual exclusion between cross-dissolve and GL transitions | ✓ Good — D-02 mutual exclusion simple to enforce |
| Dual-texture WebGL2 pipeline for GL transitions | gl-transitions.com convention with dual capture from exportRenderer | ✓ Good — identical preview and export rendering |
| Optional fields on KeyPhoto for solid/transparent | Minimal structural change across 15+ callsites vs discriminated union | ✓ Good — pragmatic, avoided massive refactor |
| soloStore as session-only state | Solo mode is ephemeral preview behavior, not project data | ✓ Good — no persistence overhead |
| 2-panel adaptive sidebar over 3 panels | Layers merged into Sequences panel with icon toggle | ✓ Good — simpler UX, one fewer resizer |
| Progressive .mce format v8→v13 | Each phase bumps version with serde(default) backward compat | ✓ Good — seamless loading of any version |
| spawn_blocking for FFmpeg encoding | Keeps blocking I/O isolated from Tauri main thread | ✓ Good — fixed UAT export hang |
| Shared signal (motionPathCircles) for cross-component coordinate exchange | Simpler than prop drilling; matches signal-based architecture | ✓ Good — MotionPath→TransformOverlay communication clean |
| Snapshot-before/commit-on-release undo for transform gestures | Deep clone on pointerdown, single pushAction on pointerup | ✓ Good — clean undo for move, rotate, scale, duplicate |
| Edge anchor captured once on pointerdown for non-uniform scale | Prevents floating-point drift from per-frame recomputation | ✓ Good — stable scaling with no cumulative error |
| Visibility as optional boolean (undefined=visible, false=hidden) | Backward compatible; no migration needed for existing paint data | ✓ Good — existing strokes render correctly without field |
| S key remapped to select tool in paint mode (Alt+S for solo) | S key more useful for tool switching; solo toggle less frequent | ✓ Good — matches other tool shortcut patterns |
| fit-curve + bezier-js for freehand-to-bezier conversion | Mature libraries; fit-curve gives Douglas-Peucker fitting, bezier-js provides cubic math | ✓ Good — accurate path fitting with minimal code |
| BezierAnchor type with in/out handles and smooth flag | Mirrors industry-standard anchor model (Illustrator, Figma) | ✓ Good — intuitive handle manipulation, corner/smooth toggle |
| Progressive simplify button over automatic simplification | User controls detail level explicitly; auto-simplify removed too much | ✓ Good — reverted auto-simplify after user feedback |
| Unified keyframe upsert path (upsertKeyframeValues/Transform) | Eliminates dead-end transientOverrides routing | ✓ Good — sidebar and canvas drag edits both flow through keyframes |
| Map<string, Map<number, PaintFrame>> for paint storage | Efficient sparse frame data; per-layer per-frame isolation | ✓ Good — clean API, dirty tracking via Set<string> keys |
| paintVersion counter signal for reactivity | Non-reactive Map storage + explicit signal bump = controlled re-renders | ✓ Good — solved disappearing strokes without making all Maps reactive |
| Offscreen canvas compositing for eraser and onion skin | Isolates destination-out and global alpha operations | ✓ Good — correct rendering without side effects |
| Paint sidecar JSON files (paint/{uuid}/frame-NNN.json) | Keeps .mce file lean; paint data can be large | ✓ Good — pre-save write order prevents sync issues |
| p5.brush standalone over custom WebGL2 brush renderer | Replaced ~2000 lines of broken custom code with ~200 lines of adapter | ✓ Good — spectral mixing, 5 brush styles, mature library |
| Per-frame FX cache (not per-stroke) | Spectral mixing requires all strokes rendered on shared p5.brush canvas | ✓ Good — correct Kubelka-Munk mixing, clean invalidation |
| Non-destructive FX workflow (flat → select → apply) | Users draw without FX overhead; styles applied post-hoc | ✓ Good — clean separation, rollback to flat supported |
| Separate WebGL2 context for glMotionBlur.ts | Isolation from glBlur.ts and glslRuntime avoids state conflicts | ✓ Good — independent lifecycle, no shared GL state bugs |
| Triangle filter blur kernel in GLSL | Smooth directional blur falloff vs box filter | ✓ Good — natural motion blur appearance |
| VelocityCache with seek invalidation | Math.abs(currentFrame - lastFrame) > 1 detects seek vs playback | ✓ Good — clean velocity on playback, no artifacts on seek |
| Sub-frame accumulation with Float32 averaging | Higher quality export blur via temporal super-sampling | ✓ Good — combined with GLSL velocity blur for best quality |
| Cached Roto PNG as durable truth | Phase 36.3 recovered the smallest trustworthy Roto path after Phase 36.2 failed: explicit `Save current` writes one frame into EFX Motion and reopen uses the saved PNG as reference, not editable stroke restore | ✓ Good — UAT passed for save, preview, save/load, cached-reference reopen, and navigation preservation |
| Phase 36.5 Roto cell semantics stay MVP-only | User needed trustworthy existing strip state communication without reopening interpolation, cached playback, key utilities, save-on-leave, close behavior, or full timeline redesign scope | ✓ Good — semantic view models, compact legend/status, non-color CSS cues, generated-cell guard, and cached-reference navigation fix were validated |
| Phase 36.6 save-on-leave uses source-frame save truth | Dirty Roto navigation must save the source frame before opening a queued destination, not save/open based on destination state | ⚠️ Superseded — automatic live pixel caching (quick 260714-ail) replaced save-on-leave as the final architecture |
| Phase 36.7 Roto key utilities use controller-backed real-key transactions | Duplicate, Insert, Delete, Copy, and Paste need deterministic cache/cell/canvas updates without broad UI expansion or editor integration scope creep | ✓ Good — UAT passed for live key utility flow, generated/empty guards, dirty save-before-action, regression tests, typecheck, and user-story coverage |
| Phase 38 uses production → native UAT → post-UAT regression | Visible Copy/Paste, capsule, and tooltip behavior must be approved before tests are rewritten around it | ✓ Good — all 33 native steps passed before Plans 38-07/08; the final 967-test/typecheck/build gate is green |
| Phase 36.8 Signals/controllers as the Roto state boundary (no XState) | PhysicsPaintStudio god-component with scattered useState/useRef/useEffect was the regression root cause | ✓ Good — compact signals boundary owns Roto coherence; planned state-machine phase removed as obsolete |
| Phase 36.14 canonical physical-frame model (stable keyId, direct appFrame) | Source/display timeline ambiguity caused recurring Roto timing bugs | ✓ Good — atomic acknowledged transactions with ripple semantics locked; enabled-only interpolation persistence |
| Phase 36.14 finalizeProposal as single authority for timeline mutations | All key operations (including later group ops) resolve through one validator/guard path | ✓ Good — Phase 37 group drag/delete/Force Spacing admitted with zero bridge edits |
| Roto Script Play fusion (quick 260717-m9k) | Separate Play workflow duplicated script replay; one algorithm belongs in Roto SCRIPTS | ✓ Good — Play Script commits parent-authoritative real-key batches; separate Play workflow retired |
| Durable Roto script library (quick 260716-dby) | Scripts must survive sessions as autonomous JSON presets with WebP thumbnails | ✓ Good — project scripts folder with explicit load-to-clipboard |
| Phase 37 group operations as atomic transactions over canonical model | Multi-select group drag/delete/Force Spacing must not ripple unselected keys | ✓ Good — rigid group translation with zero unselected ripple, native UAT approved |
| Phase 38.1 canvas-first navigation paint before Preact propagation | Child windows must never present provisional state as accepted | ✓ Good — navigation paints engine canvas in the same synchronous tick; structural/frame-split signal graph makes frame writes O(find) |
| Tauri listen branch for physic-paint:seek-frame (G-01, quick 260801-azb) | Standalone window must track editor timeline seeks natively, not only via browser fallback | ✓ Good — regression-locked RED/GREEN coverage; native Tauri UAT approved |
| Bounded recovery track D-30: bounded-static fixes → read-only review → user-owned native UAT gate | Exact native approval is the only oracle for Roto/Studio behavior | ✓ Good — carried the 36.14 cutover and Phase 38/38.1 to green |
| Phase 41 D-04 one-way asset-transport boundary (single-token efxasset CSP grant, contract-tested) | Audio asset transport from main editor to EFX Paint must stay read-only and provenance-locked | ✓ Good — connect-src grant pinned by contract test; native packaged UAT (8 steps) approved |
| Phase 42 static/hold + color override as one renderer entry point, additive to progressive | Static/hold must not fork or regress the progressive module | ✓ Good — progressive byte-untouched; one source cycle per Apply |
| Phase 43 Loop Clip persistence joins the single canonical revision fingerprint + Undo/Redo snapshot | Loop-only edits must be revision-visible and undoable; v0.8.1 documents must load unchanged | ✓ Good — four-allowlist gauntlet passed; loop-only edits are revision-visible and undoable |
| Phase 43 one compact derived interval record per Loop Clip, lazy per-frame query | No virtual occurrence is ever materialized; consumers guard the typed union exhaustively | ✓ Good — resolution, preview, playback, and export share one store authority |
| Phase 43.1 stable-key incoming-break ownership as a complete persisted collection | Interpolation breaks are canonical facts owned by stable real-key identity, never a mask | ✓ Good — malformed/stale proposals fail closed; empty-segment insert is one atomic transaction |
| Phase 43.2 Group lifecycle + Action retention as leased, parent-authoritative transactions | Exact frame COW, no optimistic publication, durable Rust Action transactions | ✓ Good — canonical lease ownership; committed-only settlement ledgers |
| Phase 43.5 Timeline Toolbox + Push as one rigid atomic multi-object translation | Push is the exclusive multi-object movement owner; Group drag stays local | ✓ Good — persistent 43.1 gap breaks; one Undo/Redo; native UAT approved |
| Phase 43.6 rail-set selection as a session-only explicit selection scope | Cross-type batch ops need one shared selection with fail-closed reconcile | ✓ Good — pure reducer, batch Move/Delete/Key Spacing/Solo, exact selection restore on Undo |
| Phase 44 five-surface version single-source (REL-01) + credentialed signed release | Version must never drift across surfaces; publication is one-way and auditable | ✓ Good — signed/notarized/stapled, published as GitHub Latest, 15-item stop-condition checklist |
| Phase 52.3 FrameEntry discriminated union (content/paint/gap) with dense enumeration gated on `entries.length === 0` | The paint-only enumeration branch was never designed (quick 260919-azh verdict NEVER-WIRED); a fail-closed union keeps D-08/D-10 filter semantics explicit | ✓ Good — parked Cases C/D green, refusal unreachable for paint content, 7/7 native UAT rows across formats/resolutions/scales |
| Phase 52.3 one shared `entry.globalFrame` predicate across enumeration, render gating, and export preload | Positional-vs-global conflation produced all-transparent selected-fx exports (RESEARCH Pitfall 1) and an empty preload window (review CR-01) at fx inFrame > 0 | ✓ Good — CR-01 closed RED-first (50ecd5e4 → 3e84c120); preload, render gate, and enumeration provably share one predicate |
| Phase 52.3 playback activation of the owning fx sequence when the playhead enters paint frames is deliberate (D-08-consistent) | Dense enumeration makes playback cross fx-owned frames; deactivating would fight the selected-fx mental model | ✓ Good — pinned in playbackEngine tests; UAT Row 7 confirmed as callout, not a bug |
| Phase 52.5 document sound as reference-only `audio/` persistence + closed bridge keys (LAUNCH_KEYS/DOCUMENT_AUDIO_KEYS fail-closed) + mix-not-contend clip dispatch | Sound bytes must never enter the .mce document; ad-hoc bridge keys would reopen the injection surface; Studio claim and main playback must mix rather than contend | ✓ Good — 10/10 UAT, threats_open: 0, single decode keyed by sound.id, export mix gated by tested pure functions |
| v1.0.0 clean-break versioned EFX Paint document (no migration/compat shim; pre-v1.0 rejected at parse time) | Migration code for a format that never shipped publicly is dead weight; legacy data fails explicitly instead of rendering wrong | ✓ Good — 5-fixture rejection truth table; native UAT confirmed clean pre-v1 projects still open |
| v1.0.0 one document format everywhere (D-03): session file, bridge launch context, standalone engine, main persistence all re-wired to the same v1.0 model | Divergent per-surface formats were the root of earlier persistence bugs | ✓ Good — SerializedProject consumer sweep completed; legacy version:2 session files distinctly rejected |
| v1.0.0 track-addressed runtime (per-track maps, revision signals, track-scoped operation leases) over parent-layer addressing | Multi-track editing needs isolation guarantees at the store layer, not UI discipline | ✓ Good — Phase 46-47 UAT: edits never cross tracks; stale async commits fail closed |
| v1.0.0 `getFlattenedFrame` as the sole content path for main preview and export (CMP-01 keystone) | Two composition paths guarantee preview/export drift | ✓ Good — pixel acceptance matrix + native parity UAT green |
| v1.0.0 fond collapsed to one document-fallback authority (D-11) | The per-track roto metadata walk duplicated resolution logic across surfaces | ✓ Good — one resolution, two consumers (gate/draw) pinned by test; 260920-k34 approved |
| v1.0.0 bytes/ImageBitmap frame runtime + Rust WebP-lossless + 512 MB LRU over base64 dataUrl strings | base64 strings caused decode storms and O(n) memory inflation at HD | ✓ Good — 52.1 leave-perf blocker resolved (5–8s → 120ms); HD native resolution shipped |
| v1.0.0 references-only `.mce` package with per-file change tokens behind one transaction | Images/heavy media as disk refs keep documents light; transactional save keeps them consistent | ⚠️ Revisit — Known Gaps PKG-06/BKG-09: display-class setters skip the change-token rotation, so display-only edits revert on reopen |
| v1.0.0 XState v6 + Effect v4 pilot on stroke finalization + flush pipeline (measured, not adopted on reputation) | Hand-rolled FSMs from timers/boolean flags caused races; conventions needed proof before widening | ✓ Good — pilot verdict admitted on T4/T5 + inspectability; `efx-async-orchestration` skill written |
| v1.0.1 dual-language `.mce` law: every field declared in BOTH TS interface and Rust struct | serde silently drops undeclared keys on open; TS mocks never cross the boundary | ✓ Good — enforced mechanically by mceFieldContract.test.ts |
| v1.0.1 contract test diffs TS interfaces vs Rust structs (not call sites) | Interface IS the emit contract; catches declared-but-not-emitted too | ✓ Good — 4/4 tests green, self-test proves the diff is live |
| v1.0.1 round-trip pin pattern: Rust save→open + TS build→hydrate for every persistence fix | A fix that patches one side can still lose the value at the other boundary | ✓ Good — N1-N4 all carry both pins |
| v1.0.1 release hard rules 10+11: never publish before audit; delete-and-rerun a known-broken release | v1.0.1 incident: first publish went out pre-audit and was known-broken | ✓ Good — rule enforced in efx-motion-release skill |
| v2.0.0 is MAJOR: full paint engine + accepted `.mce` clean break is not a 1.x minor | Semver law from now on: MAJOR = new product shape / accepted break · MINOR = module or major feature · PATCH = debt | ✓ Good — shipped as 2.0.0; the single-engine watercolor redesign still qualifies as a new product shape |
| v2.0.0 CLEAN BREAK ACCEPTED — no migration code, no dual-format readers, no backward-compat shims/branches; engines must not be slowed for compatibility | The release matters more than compatibility; v1.0.1 projects/scripts may stop opening or replaying | ✓ Good — shipped with zero migration code and explicit pre-v1 rejection |
| v2.0.0 fail-closed is data honesty, not compatibility — any unreadable script/asset refuses with a named visible error (53.1 law); never drop data silently | Clean break does not license silent data loss | ✓ Good — four named Apply refusals + no-partial-write pins |
| v2.0.0 ONE shared Studio engine (script, cache, timeline) for all modules | Studio script law is shared; engine AND UI isolated per paint | ✓ Good — one Studio engine serves the shipped Water color module |
| v2.0.0 host APIs are generic over the per-engine stroke payload — never engine-specific params | The host split is the hard prerequisite of any future engine; pay it once | ✓ Good — `StudioStroke<P>` / `EngineAdapter<P>` with an import-graph pin |
| v2.0.0 efx-watercolor CONSUMES efx-spectral; never duplicate the mixing code inside the watercolor engine | Shared mixing would keep one implementation | ⚠️ Superseded — single-engine pivot (261027-klx): the vendored Watercolor Playground owns its spectral implementation; `efx-spectral` is off the production path |
| v2.0.0 brush-pack snapshot travels in `.mce` | Deliberate exception to the 52.2 refs-only law | ⚠️ Superseded — brushes are preset-only, so `brushPack.entries` is empty by design |
| v2.0.0 time = fixed tick grid (60 Hz), integer ticks, never raw ms; determinism = same script ⇒ same pixels, FNV-1a traceSeed per stroke, no `Math.random()` in deposit/sim path | Script replay parity and engine reproducibility | ✓ Good — `HOST_TICK_HZ = 60`, determinism contract tests green |
| v2.0.0 module switcher designed for three modules (Brush \| Water color \| Krita) | Krita was scoped as the v2.1.0 slot | ⚠️ Superseded — the switcher and Krita placeholder were removed pre-publish (261102-iv5); Krita is neither implemented nor planned |
| v2.0.0 single-engine pivot (261027-klx): Water color is the only paint engine and the only module; Brush retired with engine-1 | Two engines doubled the surface for no shipped user value; the watercolor engine is the product | ✓ Good — native UAT approved 2026-10-27; engine-1 modules deleted |
| v2.0.0 brushes are preset-only; custom PNG/JPG tip import retired | The import surface belonged to the retired Brush tab and had no preset-pack consumer | ✓ Good — `brushPack.entries: []` written by design; no observed defect |
| v2.0.0 watercolor paper is baked into the sheet, not composited through `paperPass` | Double modulation through `paperPass` produced visible speckle; one engine-owned paper term keeps display/bake parity | ✓ Good — paper changes are a cache miss; CR-01 partial-alpha wash waived |
| PAPER-03 paper-id changes are display-only, not an undo step; the grain pair (strength/scale) stays undoable | A paper id is a display choice; undo entries for it would be noise in the ledger | ✓ Good — one merged ledger entry per grain edit; user decision 2026-11-02 |
| Module switcher + Krita placeholder removed pre-publish (261102-iv5) | The switcher belonged to the Studio, never the editor; one module means no switching surface | ✓ Good — shipped editor top bar has no switcher |
| v2.0.1 rail gap closure proves ghost-source coverage over every final clip, and scopes the canonical retime narrowing to the move branches | CR-04 cross-clip ripples could erase another clip's sources; the canonical narrowing also reached authorized Force Spacing, whose D-14/D-24 path must keep retiming | ✓ Good — verification 57/57 on 2c0f22ce0, full suite 7293 green; CR-01/CR-04/CR-05 fixed (98f0b14dc), spacing retime restored (2c0f22ce0) |
| v2.0.1 Key Rail → Standard cycle reuses the existing Loop Clip record (no new persisted field) | A conversion that needs a schema field would break the PATCH scope law; a provenance-free Standard clip already expresses the result exactly | ✓ Good — one undo entry restores the Key Rail, cancel writes nothing, no `.mce` change |
| v2.0.1 single-key drag law A chosen at discuss-phase: exactly one referencing loop = independent cycle; shared linked cycles keep D-11 and the rigid-group copy | Relaxing D-11 globally would let one drag silently retime another clip; the single-reference case is the one the user actually means | ✓ Good — group order proof and shared-cycle rejection stay green |
| v2.0.1 + Key/paint after a rail dissolves it only behind a one-shot "Edit this rail?" prompt (Convert to Standard / New rail) | The dissolve discards the rail's script/reveal effect; that loss must be the user's explicit choice, not a silent consequence of adding a key | ✓ Good — UAT approved 2026-11-05 (261105-raf); New rail is a real forceNewSegment lane |
| v2.0.1 VIS-02 rows ship at 31px, not the spec's 30px | The UAT round showed the rails needed +1px spacing to stop reading as a single mass | ✓ Good — recorded as an accepted supersession in the requirements archive; `rowHeight` token drift is tracked as debt |
| v2.0.1 stays a PATCH: no `.mce` change, no new module, motion channels deferred to v2.1.0 | The v7 rail surface is what motion channels build on; mixing them into a patch would double the audit surface | ✓ Good — 15/15 requirements, 14/14 links, 7/7 flows, zero gaps |
| Vector path state is a document property, not session state; wireframe/draft/selection never enter the revision or the export | Keeps replay and export parity honest and makes the cache key a pure function of the stroke payload | ✓ Good — determinism and export-parity pins green |
| Per-vertex paint variability is two sparse channels: the anchor width factor (exposed as "Vertex size") and an optional anchor `color?` | The user revised VEC-04 mid-phase: colour is genuinely per-vertex, but a second size channel or a per-vertex brush would duplicate existing semantics | ✓ Good — one undo entry per gesture; colourless paths keep byte-identical output |
| The simple-ribbon engine and the `renderMode` field were removed rather than migrated | Carrying a second render path through the codec, the `.mce` and the engine cost more than it returned; a clean break beat a migration shim | ✓ Good — codec skips the legacy byte; ribbon rows retired from the UI review |
| Vector strokes replay as a mouse stroke with speed owning the pressure, at a hand's cadence | A flat synthetic pressure read as a dead stroke next to hand-painted work | ✓ Good — UAT row R1 confirmed native-feeling drag at the 10-stroke reference sheet |
| v2.1.0 conversion is one-way: the first anchor/handle edit replaces the hand-recorded samples with the re-sampled spine | Keeping both representations would need new fields and a migration, and would leave a "converted" mode hanging over every later operation; the undo ledger already restores the hand points | ✓ Good — one ledger entry carries the conversion; UAT row D confirmed undo/redo restores the wash |
| v2.1.0 curve mode is source-only for Loop Clips — an edit re-bakes the source and every occurrence presents the new pixels | Per-occurrence edits would need a materialization path and a "which copy" rule for every later operation; one source-scoped cache identity already serves every occurrence | ✓ Good — no per-occurrence key/script/cache entry; UAT rows E/F passed |
| v2.1.0 conversion drops recorded stylus tilt (`tx`/`ty` stamped 0); select-then-move is the vertex gesture grammar | Carrying tilt needs a nearest-source carry/remap with no clear win; select-then-move keeps selection from nudging the path. Both were accepted with the phase UAT | ✓ Good — recorded as deferred WR-02 in the review disposition, revisit as a follow-up, not a blocker |
| `vectorDrawn` is persisted provenance, not derivable state | A drawn path and a converted painted path both carry anchors, so the stroke list could not name `Vector` apart from `<Tool>-Vector` without a stored marker | ✓ Good — codec flag bit 4, mirrored in the `.mce` two-language contract; copy seam pinned |
| Rail Motion is applied once at the compositor, never baked into frames; motion joins the canonical document revision but never the raster/cache key | Baking would force a re-bake per drag and put sampled values in the flattened memo; splitting canonical vs raster revision keeps drags cheap and save/reopen honest | ✓ Good — one transform at both draw sites; drags invalidate the composite only |
| Durable rail identity is derived and reconciled at real edit operations (Gate B), not from `firstKeyId` | Motion attached to a derived identity would silently move to another object after split/merge/paste | ✓ Good — reconciler + orphan handling pinned by Gate-B edit tests |
| Timeline zoom has ONE session-only pitch authority every frame→pixel consumer reads; no context provider, no CSS scale | A partial conversion makes gestures and rendering disagree at non-100% zoom; a CSS scale double-scales client-rect mappings | ✓ Good — literal-`18` audit reached zero; per-layer memory in the main realm, never persisted |
| Vector painting is a second stroke kind on the one engine, not a second engine; wireframe is the drag-time performance mode | A second engine would double the surface; the shared compositor and AQTL codec already carry the new geometry | ✓ Good — shared editing surface with curve mode; export parity pinned |
| Motion-only commits are NOT routed through the physical-edit ledger (MOTN-12 undo half) | Accepting the deviation kept a non-destructive, explicitly removable operation out of the critical path for v2.1.0 | ⚠️ Revisit — accepted deviation 2026-11-14; follow-up candidate routes motion commits through the coordinator for one ledger entry per operation |
| The brush tip mask lives inside the `.mce` (`brushPack` root key + content-addressed `brushes/<sha256>.webp`), the documented exception to the refs-only package law | A tip is document state, not media: a path reference would break the "copy the project directory alone" guarantee that TIP-09/TIP-16 demand | ⚠️ Superseded by quick 261116-inu — the machine-level 512×512 user texture library replaced the `.mce` carrier (brushPack, per-project assets and the three built-ins removed); source images are discarded at import |
| Per-stroke `engine.textureId` travels in the per-track snapshot wire (AQTL v3), not in a side channel or the top-level stroke `brushId` | The SNP1 restore wholesale-replaces the timeline on every Studio boot, so any field the AQTL body omits is silently stripped before Save Script captures it — that was G-63-5 | ✓ Good — clean-break v3 with v1/v2 refused (`unsupported-version`), extended to AQTL v4 (`engine.textureId`) in the machine-level library pivot; verified live in UAT test 7 |
| A refused snapshot read/decode latches `refusedRestore` and withholds every routine save until a successful commit | Silently closing after a failed restore writes a project missing the user's work — the failure has to be loud and sticky, not a one-shot warning | ✓ Good — CR-01/CR-02 closed; the latch is binding-scoped and only a successful `sessionOnly` purge commit clears it |
| v2.2.0 machine-scoped imported-only texture library (quick 261116-inu) supersedes the per-project mask carrier: 512×512 content-addressed masks under `~/.config/efx-motion/brushes/`, scanned at app start, `.mce` brushPack + per-project assets + three built-ins removed | A tip must reproduce from the machine library across projects; the per-project carrier contradicted the artist's 2026-11-16 ruling and the 512×512 import cap | ✓ Good — UAT approved 2026-11-16; REQUIREMENTS records the supersession; catalog/registry replace-only, degrade-per-tip |
| Viscosity is additive — a 0..100 global raising dissipation and suppressing spread at exactly two engine sites, never a redefinition of `flow`; neutral default bit-identical | Existing projects and `flow` semantics must survive untouched; one snapshot per stroke like `lift` | ✓ Good — MED-02/03/05 green, neutral-identity probe byte-identical |
| Medium records are plain serializable data and every selection is ONE store write; the medium id is advisory and the per-stroke params snapshot authoritative | A medium switch must cause-and-effect in one stack; a project opened on another machine must replay identically | ✓ Good — MED-10/12 pins; later reshaped to two media by quick 261124-iq9 |
| Thickness is ONE document-resolution half-float channel lit as an emboss; the document Light is a render parameter entering the cache fingerprint, never stored in paint | Heavy paint must read as body the moment a heavy medium is picked; a light change must be a deterministic cache miss | ✓ Good — emboss 0 / intensity 0 byte-identical; light on every enumerated render path except the declared 64-07 bake deferral |
| `Body` is bag-only with no UI row (artist ruling 261121-mtu) and one shared `bodyCurve` drives both the cover pass and scattering; `Body` 0 takes no cover pass; bristle responses keep the Body-independent delivery law | One control must move both order and opacity; the artist ruled no row; the bristle path has its own delivery law (amendment 4) | ✓ Good — MED-19/21 amended; cover pass erodes settled pigment + thickness before deposit; undo restores both |
| Coverage composite (Spike 001) replaces the Lift-program-reuse contract: ONE persistent one-channel coverage pair + small cover programs; committed alpha is opaque and display alpha is the named darkness-only law (`visible alpha = 1 − min(RGB)`) | Coverage must drive order without exposing a coverage export channel; the parity matrix must measure what ships | ✓ Good — white-over-blue and alpha-law pins green; coverage stays a probe instrument |
| Scattering `S` is one broadband scalar riding `inkB.a`/`fixedB.a` with `Body` deriving it; `S = 0` runs the exact legacy exponential (`SCATTER_EPSILON = 1e-3`); white-gouache retired | No new pass or target for scattering; zero-scattering renders must be bit-identical | ✓ Good — MED-32..38; scatter and order compose (Body 50 glaze, Body 100 cover+scatter) |
| Acrylic bristle deposit (Spike 002): deterministic per-bristle reservoirs + 5-nearest gather, last-touch `R32F` wet gate (`exp(−age/wetSeconds)·coverage`), `Feather`/`pickup`/`refill` canonical globals, pinned paper seed; non-bristle responses byte-identical | The reference's physical end — each bristle carries paint, picks up what is under it, deposits on the paper threshold — at bounded cost and replay determinism | ✓ Good — 64-21..64-24 gates green; waves 3–8 retired by the artist's 2026-11-22 ruling |
| Probe harness (headless Chrome captures, law blocks, scenario invariants, committed baselines) is a first-class acceptance instrument | Bit-identity and the alpha law need numeric proof, not visual inspection | ✓ Good — neutral-identity, white-over-blue, cover-lift/advect/textured and red-over-blue-50 gates; WR-03 committed baselines expected-red by declared deferral |

## Evolution

This document evolves at phase transitions and milestone boundaries.

**After each phase transition** (via `/gsd:transition`):
1. Requirements invalidated? → Move to Out of Scope with reason
2. Requirements validated? → Move to Validated with phase reference
3. New requirements emerged? → Add to Active
4. Decisions to log? → Add to Key Decisions
5. "What This Is" still accurate? → Update if drifted

**After each milestone** (via `/gsd:complete-milestone`):
1. Full review of all sections
2. Core Value check — still the right priority?
3. Audit Out of Scope — reasons still valid?
4. Update Context with current state

---
*Last updated: 2026-12-17 after Phase 66 completed (8/8 plans); milestone v2.2.1 Image Projection (Reference Overlay) & Megascans Decals (PATCH) in progress — driven by `SPECS/v2.2.1/image-projection-decals.md` (PROJ-01..13). Previous: v2.2.0 closed 2026-12-14 (2 phases, 48 executed plans, 55/55 requirements satisfied, audit verdict `tech_debt` with zero blocking gaps).*
