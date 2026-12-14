# Water color Studio

[← Back to README](../README.md)

Water colour painting ships as **efx-watercolor**, a complete interactive engine running inside the standalone Studio window. Opening a paint layer launches the Studio as a single-window session: while the Studio is open the main window hides and the Studio owns the layer session. The engine simulates wet, mobile and fixed pigment on a 60 Hz integer tick grid; **Play Script** records strokes and replays the physics across frames.

The paint itself — Mediums, Viscosity, thickness, Emboss and light, Body, scattering, the bristle surface responses, the tip sampler — is documented in [Medium Engine](medium-engine.md). The brush-tip library is documented in [Brush Tips](brush-tips.md).

<!-- Screenshot: Water color Studio — Roto timeline -->

## Studio Window

- **Typed editor bridge** — the parent editor and the Studio communicate through a typed Tauri/postMessage bridge with exact acknowledgements ([`app/src/lib/physicPaintBridge.ts`](../app/src/lib/physicPaintBridge.ts)), including native frame synchronization via the Tauri-native `physic-paint:seek-frame` path.
- **Launch & geometry** — double-click a paint layer row in the main sidebar to open the Studio; on every open the Studio window mirrors the main window's current bounds.
- **Main-editor identity** — the layer row shows its display name, accent color, and entry points; the layer spans the visible timeline view at the current zoom/scroll, and new layers stack at the top of the layer list.

## Studio Layout

- **Right panel tabs** — Color, Brush, Paper, Render (light and the Brush & tip sampler), with the tool pane's Paint / Track / Audio tabs and the Scripts / Onion / Motion options tabs. Any right-sidebar tab can be dragged out of the sidebar to detach into a floating sheet; closing the sheet restores the tab to its seat.
- **Brush tab** — the response library in two always-expanded groups (Watercolor, Gouache) plus the Tips texture section that closes the library ([Brush Tips](brush-tips.md)).
- **Paint tab** — the active tool's rows only: a fixed top section with Brush size, Grain and (for bristle responses) Opacity, the Tip spacing mode row, then the medium / paint / drying / noise / fibers / watercolor / relief groups the active tool and medium actually read.
- **Render tab** — the document light (Azimuth, Elevation, Intensity) and the Brush & tip section (Pressure size, Tip blur, Sampling, Motion blur) ([Medium Engine](medium-engine.md)).
- **Top bar** — the tool pill, the texture trigger (opens the floating texture modal), brush controls and the Script switch.

## Deterministic Roto Timeline

- Stable physical-frame keys with direct frame positioning, generated interpolation, dynamic interpolation spacing controls, and a document-level interpolation mode.
- NLE-style ruler seek with a playhead bar — drags update only the playhead and audio mid-drag (full navigation settles on release); the viewport scrolls the complete frame range independent of the current selection, and on open it scrolls to the frame you launched.
- Live PNG pixel caching with durable alpha composites, cached playback, and real-key repaint.
- Undo/redo: accepted-only history, 10 levels per brush.
- Movement & groups: single-key drag, rigid multi-select group drag, group delete, and Force Spacing.
- Editing: Scissor splits generated frames mid-interpolation; + Key joins an existing rail when it lands inside a segment (or clears an interpolated frame to empty); Select All; Clear blanks the selected real key.
- Clipboard: group Copy, Paste, Duplicate, and fail-closed Cut — with a Raster | Script toggle on the key-action group.

## Roto Scripts Library

- Durable project-scoped library of reusable JSON presets with WebP thumbnails, plus a Copy Script / Apply Script clipboard. Tab bars and the Actions toolbar stay pinned while only the scripts list scrolls.
- Apply creates a Loop Clip on the main timeline — link to an existing cycle or create a new one; Play Script replays a multi-frame sequence into the source cycle (the former separate Play workflow lives here).
- Every Action from every physics layer is visible in the Scripts panel and applies to the layer that is current when you apply — with an All / current-layer scope selector.
- Apply and Clear live in the Tools popover under an Actions section.

<!-- Screenshot: Roto Scripts panel -->

## Document Sound Track

- The paint document carries its own sound clip (dialogue or foley for the animation being drawn): waveform in the Studio timeline, drag to reposition, trim start/end points.
- Studio playback plays the clip; the main editor plays it mixed with the main-timeline audio (music/ambience keeps its role and stays read-only in the Studio).
- Edits sync across both windows and survive save/reopen — `.mce` keeps the sound as a disk reference, never copied into the package.

<!-- Screenshot: Document sound waveform in the Studio timeline -->

## Tools

The five-tool row — **Medium** (B), **Watercolor** (N), **Water** (W), **Pen** (P), **Eraser** (E):

- **Medium** paints with the active response — a Watercolor-group response runs the fluid simulation, a Gouache-group response lays a bristle film ([Medium Engine](medium-engine.md)).
- **Watercolor** paints the fluid wash; **Water** only acts on live standing water (greyed while the sheet is dry); **Pen** lays crisp ink directly (faintly wet, so it feathers a little); **Eraser** lifts paint, with **Dry** as an action in the Watercolor module section.
- A Photoshop-style foreground/background swatch with X-swap; clicking the swatch opens a mini HSV picker (release-on-box-click closes it, the hue stays).

## Selection & Editing

- **Select mode** (Move/Edit): a click selects the newest stroke under the pointer; Cmd/Ctrl toggles membership; **Alt-drag duplicates**; **Alt-click deletes**; a **freehand lasso** selects every stroke whose footprint lies inside the loop.
- **Path editing** — a painted stroke opens its curve edit lazily on entry; a commit is one undo entry and re-bakes from the recovered pre-script base, so erased regions stay erased and the texture is not re-rolled.
- **Per-stroke visibility** — hide/show a stroke without touching its paint (the recorded timeline keeps the stroke; the render seams skip it).
- **Stroke list** — real family names (Medium, Medium-Vector, Emboss, Watercolor, Vector), drag reorder, visibility toggles.
- **Draft mode** paints on the live sheet without a full re-bake; leaving a clean draft exits with no re-render.
- **Duplicate** carries the script; **Apply Script** and **paste** install the scripted paint as one undoable edit.
