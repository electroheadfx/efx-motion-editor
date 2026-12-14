# Release Notes

[← Back to README](../README.md)

## What's New in v2.2.0

Phases 63-64 of the v2.2.0 milestone (Brush Tips & Medium Engine) plus the in-milestone quicks. **Compatibility: v2.2.0 changes the project document and moves brush tips to a machine-level library. Back up projects created with v2.1.0 before upgrading.**

| Area | Shipped |
|------|---------|
| Brush tips — the texture axis | A brush has two independent axes: the response (physics) and the texture — an optional 512×512 mask that replaces only the dab's footprint. The Brush tab's Tips section leads with Import and lists the texture strip (Default first, then the library); the top bar's texture trigger opens the same strip in a floating modal. An import selects on arrival; a texture applies to every response and never selects a group. |
| Imported tips | A PNG/JPG becomes the actual brush tip: one 512×512 mask derived once at import (alpha when the image carries transparency, else luminance with mean-luminance polarity) and stored in the machine-level library `~/.config/efx-motion/brushes/` — content-addressed lossless WebP, `catalog.json`, `clones.json` — scanned at app start. Caps: 64 MB / 64 MP. Strokes carry the tip id and a per-stroke rotation; on a machine without the tip the stroke replays with the response's own tip. |
| Built-in tips & clones | 44 built-in tips ship in the bundle (120 `.mask` files): 19 parents carry four variation children each (76 child masks). Clones register at boot as `${id}#vN`; a parent with children shows an orange dot; each stroke allocates one clone at random and records it as its textureId. |
| `studio-tips` CLI | `pnpm studio-tips` manages the machine library and the built-in bundle: list, generate/preview four variation children (deterministic flips + border-weighted cloud displacement), attach/detach child images, import with or without children, rename, move between realms, delete. |
| Mediums & brush groups | The brush library lists two always-expanded groups: Watercolor (11 responses) and Gouache (9: Gouache, Acrylic, Impasto soft, Impasto hard, Chalk, Fiber soft, Solid Bristle, Solid paint, Pen 1B). Selecting a response applies its group's medium record in one write; switching inside a group keeps your tweaks; Reset restores the active medium in one undo entry. Per-response landing bags: a first pick lands the response's tuned size, colour, texture and Tip spacing mode. |
| Viscosity | A new Viscosity global thickens the watercolor medium: raises dissipation and lowers the spread floor; snapshotted per stroke; changing it after a stroke settles never re-processes the pigment. |
| Thickness & light | A document-resolution half-float paint-thickness field — every dab deposits through its own tip footprint and deposits accumulate. Emboss lights the thickness gradient (normal + light maths, Blinn half-vector, specular sheen); the per-document light (Azimuth 0–360, Elevation 0–90, Intensity 0–4) lives in the Render tab, persists, and re-lights committed frames. Cmd-held at stroke start smooths the relief band and paints nothing. |
| Body & scattering | `Body` is the order term: a non-bristle stroke with Body > 0 erodes the settled pigment under its tip footprint before depositing and scatters like a semi-opaque glaze; at Body 0 the render is bit-identical. Scattering rides the existing mobile/settled channels and composites through Kubelka-Munk layer-over-background; the white-gouache channel is retired. |
| Bristle surface engine | Eight surface responses share one surface engine: Gouache, Acrylic, Impasto soft, Impasto hard, Chalk, Fiber soft, Solid Bristle and Solid paint (Pen 1B stays on its own path). Solid Bristle is a dry study surface with a per-pixel mark, deterministic phase-free motif and pressure-invariant ink; Solid paint is its knife-tip sibling. Solid Tuning — the surface calibration bag — is stored in the document. |
| Tip sampler | Render tab → Brush & tip: Pressure size (Solid Bristle's dynamic size, 0–500 px, default 200), Tip blur (pre-filters the tip mask), Sampling (along-stroke tip repetition) and Motion blur (arc smear). |
| Tip spacing | Paint tab mode row: Projection (one full impression per stroke), Brush (the shipped tip stream), Spray (one footprint per N document pixels of travel). Recorded per stroke. |
| Stable tip heading & corners | A stabilised stroke heading (min-travel hold, net-chord, curvature floor) keeps slow strokes from flickering the tip rotation; the cursor ring follows the same law. The corner law holds the tip across a tight corner, commits with a miter and fades the tip noise. |
| Stroke-layer laws | One Opacity global (100 = opaque). Edge blur + Edge blur falloff soften the silhouette (reach 4–16, byte-identical at 0). Feather noise (0 clean / 20 base / 40–100 break-up) + Feather falloff shape the ragged edge. Fibers (Fiber warp, line, cells, value) draw the bristle trellis. Hold wet until Dry freezes wet paint until you press Dry. |
| Studio UX | Freehand lasso selection; Alt-drag duplicate and Alt-click delete in Studio select mode (and editor paint select mode); per-stroke hide/show; stroke-list families (Medium, Medium-Vector, Emboss); drag-detach any sidebar tab into a floating sheet; mini HSV swatch picker; Move/Edit dropdown lists every category including Eraser; Motion-boundaries gate; the Studio wireframe construction view is removed; Draft exits clean with no re-render; path-edit converts lazily; tab layouts and top-bar polish. |
| Dependencies | preact 11.3.0, @preact/signals 2.12.0, xstate 6.0.0-beta.12, effect 4.2.1 — exact pins in both manifests. |

This build covers Phases 63-64 of the v2.2.0 milestone. It ships as a Developer ID signed and Apple-notarized macOS (Apple Silicon) DMG.

## What's New in v2.1.0

Phases 59-62 of the v2.1.0 milestone. **Compatibility: v2.1.0 changes the project document. Back up projects created with v2.0.1 before upgrading — there is no migration path, and a project saved by v2.1.0 may not reopen in v2.0.1.**

| Area | Shipped |
|------|---------|
| Motion channels | Every rail — Standard, Motion, Static, Reveal and bare Key Rails — gains an independent Motion block: `Animate` seeds a key at the playhead and Position, Scale, Rotation and Opacity lanes evaluate separately from the rail's drawing keys |
| Compositor transform | The transform is applied once at the compositor, so Edit view, Play, the Studio program monitor and export agree frame for frame; sub-frame transforms move smoothly while content stays on integer frames |
| Rail lifecycle | Motion follows the rail through moves, copy/paste and first-key deletion; deleting the last drawing key collapses the block; a two-sided rail merge keeps the head motion, names the dropped tail range, and restores everything in one undo |
| Timeline zoom | Cmd/Ctrl+wheel and trackpad pinch zoom the Studio timeline from 0.25× to 4×, anchored on the frame under the cursor; the zoom pill adds minus/percent/plus and a one-shot 100% reset, and a plain wheel still scrolls horizontally |
| Zoom geometry | One pitch authority drives every consumer — ruler labels and ticks, non-active row cells, the current-frame marker, in-between dashes, rail and ghost spans, sound leaves — so they stay aligned at every level; each paint layer remembers its own zoom across Studio close/reopen |
| Motion persistence | Motion records round-trip through save/close/reopen with their keys, values, easing and wiggle, and never touch drawing cells |
| v7 interface | 18px channel lanes, 6×6 Motion keys, selected-block outline, a coloured chevron while the block is collapsed, and consistent `playhead` / `Motion` / `easing` / `Wiggle` vocabulary |
| Vector painting | A fifth, visually separated Pen tool draws resolution-independent vector strokes with corner and smooth anchors; the Spline pointer edits anchors, coupled handles, handle break, insert, delete and multi-select in the same surface |
| Vector paint properties | Width varies per vertex with a sparse 0.2-2.0 profile ("Vertex size"); brush and colour are per stroke, with an optional per-anchor colour override; strokes persist in the `.mce`, survive reopen and export exactly as previewed |
| Wireframe & replay | A session-only wireframe toggle draws every stroke's construction geometry as the drag-time performance mode; AQTL v2 keeps anchors, curve mode, colour and vector provenance deterministic across runs, undo/redo and reopen |
| Painted-stroke curves | Selecting a painted stroke and entering curve mode fits anchors on entry; a commit is one ledger entry and re-bakes from the recovered pre-script base, so erased regions stay erased and the texture is not re-rolled |
| Loop-aware rebake | One source-scoped cache identity invalidates every loop occurrence of an edited stroke together, and undo cancels or settles an in-flight bake at the stroke's exact pre-edit state |
| Fixes | Paint cursors now sit on the rail-edit chain under a Motion offset; returning to a cached key shows paint added since its last cache commit on the first visit; script saving is restored |

This build covers Phases 59-62 of the v2.1.0 milestone. It ships as a Developer ID signed and Apple-notarized macOS (Apple Silicon) DMG and is published as the latest release. Known limitation: Motion-only edits (adding a Motion key or channel, changing a Motion value) are not recorded in the undo ledger in this release; remove a Motion channel explicitly to revert it.

## What's New in v2.0.1

Phase 58 plus the in-milestone Studio timeline quicks:

| Area | Shipped |
|------|---------|
| Edit Rail | A selected (or double-clicked) Key Rail opens the reduced Edit Rail dialog — Cycle + Infinity only; Confirm converts the segment into a provenance-free Standard loop clip, Cancel writes nothing, and the conversion is one undo step |
| Single-key moves | A key owned by exactly one rail can be dragged on its own; keys shared by several rails keep the locked rigid-group rule; canonical rails retime their band, non-canonical rails fail closed instead of hiding a source key as an empty cell |
| Rail extension | +Key / paint after a rail extends it instead of creating a detached one-key rail: a one-key cycle dissolves at its end and an overridden repeat-1 Standard rail appends the new key while keeping its painted frames |
| v7 timeline rails | 31px paint rows on an 18px cell pitch: Standard green, Motion orange, Static violet and Reveal azure palettes; parity cycle grays, 4px row-top rail lines, grouped palette selection, selected-track header accent |
| Studio canvas zoom | Cursor-anchored zoom, Fit and 1:1 from a floating pill, wheel/pinch zoom and middle-drag pan; display-only scaling keeps the engine's client-rect mapping exact |
| Small addons | Frame/Seconds go-to popup, session-only Hand hold-to-pan tool, Push mode moved into the Tools popover, seconds-labelled ruler, and Editor paint-row alignment with the Studio v7 rails |

v2.0.1 ships as a Developer ID signed and Apple-notarized macOS (Apple Silicon) DMG. It is a patch release focused on rail editing and the v7 Studio timeline presentation; no `.mce` schema field was added or changed.

## What's New in v2.0.0

Phases 54 → 56 of the v2.0.0 milestone:

| Area | Shipped |
|------|---------|
| Runtime | Preact 11 with `@preact/signals`, one `preact` copy across app and packages; the `paintVersion` bump+subscribe discipline is preserved |
| Paint host | `@efxlab/efx-paint-host` owns the shared Studio script law — animation schedules, traceSeed, integer tick grid, script envelope — behind a generic `StudioStroke<P>` / `EngineAdapter<P>` seam |
| Water color engine | Clean-room `@efxlab/efx-watercolor` (vendored Watercolor Playground): wet-in-wet blooms, hard wet-on-dry edges, dark tide lines, four tools (brush, water, pen, lift), 15 preset tips, deterministic FNV-1a replay |
| Paper | 10 procedural papers plus the 3 recovered real backgrounds; paper is baked with the stroke, so a paper change is a cache miss |
| Studio | Single Water color module: the Brush engine, engine-1, and the editor module switcher are retired; there is no Krita placeholder — Krita is neither implemented nor planned; record → play physics → WebP bake (`diffusionFrames` ≤ 600) → cache, with the bake surviving leaving the frame |
| Play Script | Every stroke records points, pressure, tool, brush and params on the 60 Hz integer tick grid; physics replays across frames without forcing Dry at boundaries; Motion/Static runs, stacking, per-key scripts, paint-seed variation, Reveal runs |
| Stroke editing | Select / multi-select, move, rotate, scale, restack, delete, list-first Stroke settings, Draft mode, and script-authoritative undo/redo (10 levels per brush) |
| Project format | Every new `.mce` field is declared in both TypeScript and Rust; unreadable or cross-engine scripts refuse with a named visible error |

The Water color engine simulates wet, mobile and fixed pigment buffers with wet-gated diffusion, so wet-in-wet blooms, wet-on-dry edges and dark tide lines come from the simulation rather than a filter. Play Script records every stroke on the 60 Hz integer tick grid and replays the physics across frames without forcing Dry at frame boundaries; the result bakes to cached WebP frames (`diffusionFrames` ≤ 600) that survive leaving the frame. Brushes are preset-only (15 tips), and 10 procedural papers plus the 3 recovered real backgrounds are baked into the wash.

v2.0.0 ships as a Developer ID signed and Apple-notarized macOS (Apple Silicon) DMG. It is a major release: the paint module is now a single-engine Water color workstation on Preact 11 — the product ships ONE Water color engine with no Krita placeholder, and the Brush engine plus the top-bar module switcher are deliberately retired as a clean break with no migration code. Krita is neither implemented nor planned.

## What's New in v1.0.0

Phases 45 → 53 of the v1.0.0 milestone:

| Phase | Shipped |
|-------|---------|
| 45 | Versioned v1.0 EFX Paint document owned by the parent layer; clean-format break with explicit pre-v1.0 rejection |
| 46 | Track-local paint/Roto/PlayScript state, revisions, dirty tracking, and per-track caches |
| 47 | Internal multi-track timeline: track CRUD, active selection, hide/solo, opacity/blend, cross-track drags |
| 48 | Deterministic internal compositor — one flattened parent raster per frame |
| 49 | Fixed Background track with imported Loop Clips (finite/infinite repeat, gaps, fallback) |
| 50 | Photo/reference track — reference-only / reveal-source / masked-transform-source modes |
| 51 | Read-only audio monitoring in the editor — audible scrub and play-from-cursor |
| 52 | Shared mask compositor and Reveal rails |
| 52.1 | Modern frame runtime: bytes/ImageBitmap frames, Rust WebP decode, 512 MB LRU, native HD paint |
| 52.2 | `.mce` project package format — references-only, digest-verified atomic saves |
| 52.3 | Paint content export — paint-only projects enumerate every frame through the compositor |
| 52.4 | Real paint — structured bristle-footprint deposit replaces salt-and-pepper |
| 52.5 | Physics Paint document sound track — Studio waveform/trim/reposition + mixed main-editor playback |
| 53 | Integrated acceptance — automated gates, native UAT, signed/notarized release |

Alongside the phases, **84 completed quick tasks** (2026-08-27 → 2026-10-10, recorded in `.planning/STATE.md`), grouped by theme:

| Theme | Examples |
|-------|----------|
| Studio window & timeline UX | NLE ruler seek + playhead bar, workflow strip layout, pinned right panel, auto-position to opened frame, main-window geometry mirroring |
| Track rows & hide/solo | Hide is a hard off-switch, inline track-row controls, armed-solo badge, document-level interpolation mode |
| Physics look laws | Pressure-driven thickness, Spread recalibration, Shape-detail fractal noise, paper grain scale, preview == settled "one look law" |
| Studio tools | Eraser contract (fresh vs dry), Alt-to-erase, Move tool, foreground/background swatch, pressure-ribbon stroke preview |
| Scripts library | Project-scoped Actions with layer scope selector, Apply/Clear moved into the Tools popover |
| Multi-clip audio | Multiple audio clips per project, gain in dB, fade curves, waveform windowing, disk references with relink |
| Persistence & Studio sync | Rust-owned package file IO, gallery import persistence, Studio-origin state push fixes, second-layer gesture fixes |
| Sequences & canvas | Canvas size/orientation presets at project creation, span re-extend clamp, sequence-extension clamp, fond paper-first draw |
| Export | Export "Preparing" hoisted ahead of the Studio flush; paint-content enumeration verdict feeding phase 52.3 |
| Main-app integration | Physics layer row with double-click-to-Studio, layer spans the visible timeline view, new layers stack at the top, layer-stack reorder |

v1.0.1 ships as a Developer ID signed and Apple-notarized macOS (Apple Silicon) DMG. Production packaging safeguards include a complete frontend bundle entry, the generated EFX application icon set, system codesign resolution, and a production CSP with narrow data-URL grants. v1.0.1 is a debt patch over v1.0.0: a display-class save token, the video disk-reference law, and document-sound decode readiness.
