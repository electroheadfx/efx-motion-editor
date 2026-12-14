# Photo Workflow

[← Back to README](../README.md)

Import key photographs, arrange them into timed sequences, composite multi-track layers with blend modes and keyframe animation, apply cinematic FX and GLSL shaders, and export PNG image sequences or video.

## Key Photo Workflow

Import photos (JPEG, PNG, TIFF, HEIC) via drag & drop or file dialog, assign hold frame counts, and arrange into named sequences. Solid color, transparent, and gradient key entries sit alongside imported images — linear/radial/conic gradients with 2–5 stops, drag-positioned on a visual stop bar with HEX/RGBA/HSL editing, rendered in preview, thumbnails, and export.

<!-- Screenshot: Key photo strip with solid/transparent entries -->

## Multi-Sequence Timeline

New projects pick a canvas format — HD 1920×1080, HD Vertical 1080×1920, Portrait 1080×1350, Square 1080×1080, or Custom W×H steppers clamped 16–1920 px — with presets labelled for social delivery (YouTube; Instagram/Facebook posts; Reels/Stories/Shorts/TikTok vertical), plus a frame-rate preset row (6–60 fps) shared by Settings and New Project. Create, reorder, duplicate, and rename sequences with per-sequence frame rate and resolution; the canvas timeline offers zoom, scroll, thumbnails, and frame-accurate scrubbing.

<!-- Screenshot: Timeline with multiple sequences -->

## Layers & Compositor

Stack static images, image sequences, or video layers with opacity, blend modes (normal, screen, multiply, overlay, add), and transforms (position, scale, rotation, crop) with live canvas drag handles. Reorder with a single drag to any slot including top and bottom, `+ Layer` lands on top with the next free name, and double-click renames inline — names never reshuffle on reorder.

<!-- Screenshot: Layer compositing with transform handles -->

## Transitions

Fade in/out and cross-dissolve transitions (opacity and solid color modes) plus **18 GPU transitions** from [gl-transitions.com](https://gl-transitions.com/) through a dual-texture WebGL2 pipeline: Directional, Directional Wipe, Wipe Left, Wipe Down, Dissolve, Fade Color, Fade Grayscale, Swap, Window Slice, Slides, Cross Zoom, Zoom In Circles, Simple Zoom, Cross Warp, Cube, Pixelize, Dreamy, Glitch Memories. Browse with animated previews, quick-apply from the grid, and tune duration, easing curve, and per-shader parameters — swap shaders after applying without losing settings. Rendered in both the live preview and video export.

<!-- Screenshot: GL transition browser with animated previews -->

## Keyframe Animation

Per-layer keyframes with 4 interpolation curves (linear, ease-in, ease-out, ease-in-out) animating position, scale, rotation, opacity, blur, and FX parameters, with sidebar diamond editing and navigation. After Effects-style canvas motion paths show each layer's trajectory as a dotted trail — drag keyframes on the canvas to reshape paths with auto-seek and undo coalescing.

<!-- Screenshot: Keyframe animation controls -->

## Video Export

Export PNG image sequences with resolution multipliers, or encode ProRes/H.264/AV1 directly via auto-provisioned FFmpeg, following the project frame rate. Full timeline or single sequence; clicking Export shows immediate "Preparing" feedback (cancel works during preparation), then progress tracking with metadata sidecars and up to 128 sub-frame accumulation samples for motion blur. Paint content exports through the compositor — paint-only projects render every frame of the range in both canvas orientations.

<!-- Screenshot: Export dialog -->
