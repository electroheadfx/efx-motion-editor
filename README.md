# EFX Motion Editor

![EFX Motion Editor header artwork — cinematic stop-motion editor banner](docs/assets/header-efx-motion.png)

**Physical watercolor and acrylic painting, animated in time.** A macOS desktop application for creating **cinematic stop-motion films** from photography keyframes: import key photographs, arrange them into timed sequences, composite multi-track layers with blend modes and keyframe animation, apply cinematic FX and GLSL shaders, paint and rotoscope frame-by-frame, and export PNG image sequences or video (ProRes/H.264/AV1). Alongside the photo pipeline stands a second pillar — the **Water color Studio**: a standalone window where a physical paint engine (the fluid Watercolor simulation and a bristle Medium engine with named Mediums, a paint-thickness field lit as an emboss, Body, scattering and brush tips), a deterministic Roto timeline, a reusable Scripts library, and a per-document sound track turn hand-drawn animation into Loop Clips on the main timeline.

[Download the latest release](https://github.com/electroheadfx/efx-motion-editor/releases/latest) · macOS (Apple Silicon)

<!-- Screenshot: Main editor view -->

## Highlights

- **Medium Engine** — named paint mediums in two response groups (Watercolor · Gouache), a real paint-thickness field lit by a per-document light, the `Body` order term and scattering, Viscosity, and a shared bristle surface engine (Solid Bristle, Solid paint, tip sampler, tip spacing, stable tip heading).
- **Brush tips** — import a PNG or JPG and it becomes the actual brush tip: a 512×512 mask stored in the machine-level tip library. 44 built-in tips ship with four variation children each; one texture axis applies to every response.
- **Water color Studio** — its own window (the main window hides while it is open): a physical paint engine with wet-in-wet blooms, wet-on-dry edges and tide lines, a deterministic Roto timeline, project-scoped Scripts library, document sound track, and Play Script animation.
- **Multi-track EFX Paint document** — one parent paint layer holds a whole frame-animation document: internal tracks with hide/solo/opacity/blend, a deterministic compositor, a fixed Background track, a photo/reference track, and Reveal.
- **`.mce` project package** — manifest + per-layer JSON + WebP frame sidecars; references-only, digest-verified, changed-files-only atomic saves.
- **Modern HD frame runtime** — byte-backed frames with native Rust WebP decoding, a 512 MB decode LRU, a raised 1920 px working-resolution cap, and free canvas formats at project creation — HD landscape, vertical, portrait, square, or custom W×H.
- **Reveal** — photo sources revealed through paint/Script coverage, baked into keys.
- **Cinema pipeline** — 17 GPU shaders, 18 GL transitions, per-layer motion blur, multi-clip audio; ships as a signed and notarized macOS (Apple Silicon) build.

## Documentation

| Document | What it covers |
|----------|----------------|
| [Photo Workflow](docs/photo-workflow.md) | Key photos, multi-sequence timeline, layers & compositor, transitions, keyframes, video export |
| [Water color Studio](docs/watercolor-studio.md) | Studio layout, Roto timeline, Scripts library, sound track, tools, selection & editing |
| [Medium Engine](docs/medium-engine.md) | Mediums & brush groups, Viscosity, thickness/Emboss/light, Body & scattering, bristle surface responses, tip sampler, tip spacing, stroke-layer laws |
| [Brush Tips](docs/brush-tips.md) | The texture axis, imported tips, built-in tips & clone variations, the `studio-tips` CLI |
| [Features](docs/features.md) | EFX Paint multi-track document, Reveal, Rotopaint, per-layer motion blur, audio, cinematic FX, shaders |
| [Project Format](docs/project-format.md) | The `.mce` package |
| [Release Notes](docs/release-notes.md) | What's new in v2.2.0 and every earlier release |

## What's New in v2.2.0

Phases 63-64 (Brush Tips & Medium Engine) plus the in-milestone quicks. **Compatibility: v2.2.0 changes the project document and moves brush tips to a machine-level library. Back up projects created with v2.1.0 before upgrading.**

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

A neutral watercolor stroke renders bit-identically to v2.1.0 at the neutral defaults. Full details: [Medium Engine](docs/medium-engine.md) · [Brush Tips](docs/brush-tips.md) · [Release Notes](docs/release-notes.md#whats-new-in-v220).

## Canvas Motion Fork

This project uses [@efxlab/motion-canvas-*](https://www.npmjs.com/search?q=%40efxlab%2Fmotion-canvas) packages, a fork of [Motion Canvas](https://motioncanvas.io/). Currently used: core, 2d, vite-plugin, player, ui.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| UI | Preact 11.3, @preact/signals 2.12, TypeScript, Tailwind CSS v4 |
| Async orchestration | XState 6.0.0-beta (lifecycle machines), Effect 4.2 (bounded-turn queues) |
| Build | Vite 5 |
| Preview Engine | @efxlab/motion-canvas-* (fork), Canvas 2D compositing |
| GPU Effects | WebGL2 (GLSL shaders, GPU blur, per-layer motion blur) |
| Native Backend | Rust, Tauri 2.0 |
| Video Export | FFmpeg (auto-provisioned) |
| Paint Engine | perfect-freehand (flat strokes), p5.brush (spectral pigment FX), fit-curve + bezier-js (path editing), @efxlab/efx-watercolor (physical Water color + Medium engine), @efxlab/efx-paint-host (shared Studio script law) |
| Monorepo | pnpm workspaces, tsup (package builds) |
| Project Format | `.mce` package (manifest + per-layer JSON + WebP frame sidecars, references-only) |

## Prerequisites

- macOS (native title bar, file dialogs, macOS conventions)
- [Rust](https://rustup.rs/) toolchain
- [Node.js](https://nodejs.org/) (v18+)
- [pnpm](https://pnpm.io/)

## Getting Started

```bash
# Clone the repository
git clone https://github.com/your-username/efx-motion-editor.git
cd efx-motion-editor

# Install dependencies (from workspace root)
pnpm install

# Build the paint engine
pnpm --filter @efxlab/efx-paint-host build && pnpm --filter @efxlab/efx-watercolor build

# Run in development mode
cd app
pnpm tauri dev
```

## Building for Production

```bash
cd app
pnpm tauri build
```

The built application will be available in `app/src-tauri/target/release/`.

## Testing

```bash
cd app
pnpm exec vitest run
```

Never run Vitest in watch mode.

## Project Structure

```
efx-motion-editor/                # pnpm workspace root
├── app/                          # Main Tauri application
│   ├── src/                      # Frontend (Preact + TypeScript)
│   │   ├── components/           # layout, timeline, sidebar, shader-browser,
│   │   │                         # physic-paint (Studio UI), overlay, shared
│   │   ├── stores/               # Reactive state (Preact signals)
│   │   ├── lib/                  # Renderers, GLSL shaders, paint, bridges,
│   │   │                         # physics paint bridge/persistence (see SHADER-SPEC.md)
│   │   ├── efx-paint/            # v1.0 multi-track paint document model
│   │   ├── assets/brush-tips/    # Built-in brush tips (512×512 .mask + manifest.json)
│   │   ├── types/                # TypeScript type definitions
│   │   └── scenes/               # Motion Canvas preview scene
│   └── src-tauri/                # Native backend (Rust + Tauri 2.0)
│       ├── commands/             # IPC command handlers
│       ├── models/               # Data structures (project format)
│       └── services/             # File I/O, image processing, thumbnails
├── packages/
│   ├── efx-paint-host/           # @efxlab/efx-paint-host — shared Studio script law
│   ├── efx-watercolor/           # @efxlab/efx-watercolor — physical Water color + Medium engine
│   └── efx-spectral/             # Spectral pigment model (off the production path)
├── scripts/                      # studio-tips (tip library CLI), tip clone generator, release scripts
├── docs/                         # Project docs: workflow guides, release notes, assets
├── .planning/                    # GSD project planning
├── package.json                  # Workspace root (scripts, overrides, packageManager)
└── pnpm-workspace.yaml           # Workspace definition (app, packages/*)
```

## License

This project is licensed under the GNU General Public License v3.0 or later (GPL-3.0-or-later) — see [LICENSE](LICENSE) for details.

## Credits

The Water color engine (`packages/efx-watercolor`) vendors the MIT-licensed [msurguy/watercolor-playground](https://github.com/msurguy/watercolor-playground) by Maksim Surguy. Thank you, Maks, for making the engine and its published method available.
