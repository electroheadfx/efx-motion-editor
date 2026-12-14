# Features

[← Back to README](../README.md)

## EFX Paint — Multi-Track Paint Document

One parent paint layer holds a complete multi-track frame-animation document — a v1.0 clean break: pre-v1.0 paint data is rejected with an explicit dialog, never migrated.

- Multiple internal frame tracks with track-local paint/Roto/PlayScript state, revisions, and caches; track CRUD, active selection, hide/solo (hide is a hard off-switch), opacity/blend, and cross-track drags — all from inline track-row controls (grip, hide, solo, blend), plus a document-level interpolation mode.
- Deterministic internal compositor: one flattened parent raster per frame, feeding both preview and export.
- Fixed Background track with imported Loop Clips (finite/infinite repeat, gaps, transparent fallback); background images imported from the Studio gallery persist across close/reopen, and the background can be moved, scaled, and rotated with the photo-reference transform handles — lockable in place.
- Photo/reference track: reference-only, reveal-source, or masked-transform-source modes.
- Read-only, frame-synchronized audio monitoring while editing — audible scrub and play-from-cursor.

<!-- Screenshot: EFX Paint multi-track timeline -->

## Reveal

A Reveal rail — the fourth rail kind — shows a photo source through paint/Script coverage: the reference as placed is masked by coverage alpha (destination-in) and baked into keys. Progressive and static Reveal modes; create, replay, resize, or delete the rail, each with its own undo.

<!-- Screenshot: Reveal rail with baked mask -->

## Paint Layer / Rotopaint

Frame-by-frame drawing and rotoscoping directly on the canvas, powered by a perfect-freehand brush engine with pressure-sensitive strokes, 8 tools (select, brush, path eraser, eyedropper, flood fill, line, rectangle, ellipse), and onion skinning with configurable range and opacity falloff.

- **Dual-mode paint** — each frame is Flat (vector strokes) or FX (p5.brush spectral pigment); conversion dialogs handle transitions with full undo, and the mode persists per layer.
- **Brush FX styles** — flat, watercolor, ink, charcoal, pencil, marker with Kubelka-Munk spectral pigment mixing (blue + yellow = green) and per-style parameters (bleed, grain, scatter, field strength, edge darken); per-frame batch rendering blends overlapping strokes in a single GLSL pass.
- **Select & edit** — move/resize/rotate/recolor/reorder strokes, Alt-drag duplicate, bezier path editing with anchors and control handles, progressive path simplify, wireframe overlay, and a stroke list panel with visibility toggles and drag reorder.
- **Stroke draw-reveal animation** — distribute a stroke's points across a frame range by drawing speed for hand-drawn reveals, with single-atomic undo.
- **Inline color picker** — Box, TSL, RVB, and CMYK modes with live gradient sliders, HEX sync, recents, and favorites; circle brush cursor at pixel size.
- **Paint mode** — sticky edit mode (P) with a dedicated toolbar, sequence overlay (O), copy-strokes-to-next-frame, and ESC to exit.
- **Tablet & pen support** — native macOS pressure bridge with easing/taper curves, tilt, and coalesced touch events (Wacom, Apple Pencil via Sidecar).

<!-- Screenshot: Paint overlay with brush FX styles -->

## Per-Layer Motion Blur

Hollywood-style per-layer directional blur with cinematographic shutter angle (0–360°). WebGL2 preview at Low (16) or Medium (32) samples, toggled with `M`; export renders 8–128 sub-frames per output frame accumulated in a Float32 buffer with GLSL velocity blur, overridable independently from preview. A per-layer velocity cache with seek invalidation skips layers below the motion threshold — zero cost for static elements. Settings persist in the project file.

<!-- Screenshot: Motion blur preview with shutter angle popover -->

## Audio

Import WAV, MP3, AAC, or FLAC with waveforms rendered on the timeline below content tracks. Multiple clips per project with per-clip gain (dB), fade in/out with curves (exponential by default), position and trim controls with fit-to-view, mute, and drag offset; a shared audio properties panel lives in the editor sidebar and the Studio, playback stays synced, and audio persists across save/reopen as disk references.

<!-- Screenshot: Audio waveform on timeline -->

## Cinematic FX Effects

Built-in generator effects (film grain, particles, lines, dots, vignette) and adjustment effects (color grade with presets, GPU-accelerated blur), all with per-layer keyframe animation and interpolation curves.

## GLSL Shader Library

17 GPU-powered shader effects ported from Shadertoy, in a visual browser with animated previews and real-time parameter controls:

- **FX image shaders** — B&W Pixel Filter, Super Film Grain, Color Fusion, Fast Blur, Color Temperature, CRT Screen, Filmora Shake.
- **Generator shaders** (procedural timeline layers) — Star Nest, Spiral Lit Clouds, The Drive Home, Clouds 3D Fly, Sun with Stars, Neon Doodle Fuzz, Seascape, Ocean Water, Indefinite, Zippy Zaps.

The library is extensible — see [`app/src/lib/shaders/SHADER-SPEC.md`](../app/src/lib/shaders/SHADER-SPEC.md) for how to add new shaders.

<!-- Screenshot: GLSL shader browser with animated previews -->

## Media, Preview & Professional Controls

- Color-coded usage badges on imported assets, safe removal with cascade deletion and undo, and a right-click asset menu.
- Real-time preview with zoom/pan, pinch gestures, fit-to-window, fullscreen letterbox, and full-speed playback for performance testing.
- 3-level UI theme (dark/medium/light) on 28+ CSS variables, DaVinci Resolve-inspired.
- JKL shuttle scrubbing, 200-level undo/redo with drag coalescing, debounced + periodic auto-save with atomic writes, keyboard shortcuts with `?` overlay, global solo (`S`), and sequence isolation with loop playback.

<!-- Screenshot: Canvas preview with zoom -->
