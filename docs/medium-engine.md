# Medium Engine

[← Back to README](../README.md)

v2.2.0 turns the Water color engine from a single watercolor simulation into a **medium engine**: named paint mediums, a real paint-thickness field lit as an emboss, a paint order term (`Body`), scattering, and a shared surface engine for the bristle responses — while a neutral watercolor stroke renders exactly as it did before.

<!-- Screenshot: Studio Paint tab — Medium controls -->

## Two paint families

The engine carries two laws that do not share the same controls:

| Family | Responses | What it is |
|---|---|---|
| **Fluid watercolor** | the 11 Watercolor-group responses | Wet-in-wet pigment on a 60 Hz simulation: water, flow, bleed, edges, grain, viscosity, the `Body` order curve and deposit scattering. |
| **Bristle film** (Gouache family) | the 9 Gouache-group responses | A bristle carrier laying a film: pigment reservoir, dry speed, pickup, refill, body, feather, emboss, fibers. Flow, bleed, edges and grain are nearly inert here — they are watercolor settings. |

## Mediums and brush groups

The brush library (Brush tab and the floating brush modal) lists the responses in **two always-expanded groups**:

- **Watercolor** — Round, Detail, Rigger, Flat, Hake, Filbert, Mop, Sponge, Spatter, Sumi, Dagger.
- **Gouache** — Gouache, Acrylic, Impasto soft, Impasto hard, Chalk, Fiber soft, Solid Bristle, Solid paint, Pen 1B.

A **medium** is a plain serializable record `{ id, name, params }` over the shared medium keys (everything except brush size and the eraser's Lift). Two medium records ship: `watercolor` (the neutral defaults — a fresh session starts here) and the acrylic record displayed as **Gouache**. The numbers live in the records, not in per-key setters:

- Picking a response lands its **landing bag** on a first visit: size, colour, texture binding, Tip spacing mode/step, and the response's tuned global values. A response you already visited this session restores its settings.
- Switching responses inside the same group keeps your manual global tweaks; crossing groups applies the group's medium record in **one** store write.
- **Reset** restores the active medium record — every medium key, plus the four Fibers defaults — in one undo entry.
- Selecting a medium never alters already-recorded strokes: each stroke keeps the values it was painted with, and the recorded per-stroke parameters stay authoritative on replay (a project replays identically on a machine with different defaults).

## Viscosity

`Viscosity` (Watercolor context, 0–100) is the medium's thickness: it raises the water's dissipation (adding 12× at maximum) and lowers the spread floor — a thick medium stops moving almost immediately and reads denser. It is snapshotted per stroke like the other globals, and changing it after a stroke has settled never re-processes the settled pigment.

## Thickness, Emboss and light

- A document-resolution half-float **paint-thickness field** receives a deposit through every dab's own tip footprint; successive deposits accumulate, so overlapping strokes build layered relief. There is no fluid transport of thickness and no height texture.
- **Emboss** lights the thickness gradient with the same normal-and-light maths the paper relief uses: a view-fixed Blinn half-vector, a specular sheen folded in before the single clamp, and the paint colour multiplied in. The Emboss row (Paint tab, Gouache context, 0–5) is the one amplitude and is snapshotted per stroke; the engine also honours a negative recorded value, which erodes the relief. At Emboss 0 and Intensity 0 the render is byte-identical.
- **Light** is a per-document setting, never stored in paint: the Render tab's **Azimuth** (0–360°), **Elevation** (0–90°) and **Intensity** (0–4) rows, defaulting to 125° / 75° / 2. It is persisted as an optional document field, applied anew on every render — live paint, stroke re-render, Play motion, Apply Script, stroke and vector edits — and is part of the frame-cache fingerprint, so a light change re-lights committed frames.
- **Cmd + paint** is a relief-smoothing gesture: holding Cmd at the start of a stroke smooths the existing thickness band (a 5-tap cross) and paints nothing; the recorded stroke replays as smoothing.
- Undo and redo protect the thickness alongside the pigment it sits on.

## Body and scattering

`Body` is the order term — how much a stroke takes over what is already on the sheet. It is a canonical medium key (0–100) carried by the medium records and snapshotted per stroke; it has no slider row (Reset restores it with the medium).

- **Fluid watercolor responses** — a brush stroke with `Body` above 0 erodes the settled pigment under each dab with the Lift program, through the stroke's own tip footprint (full at the core, partial at the edges, so the border blends), **before** that dab deposits its own pigment. Standing water and mobile pigment are untouched, so a light stroke over a still-wet dark area mixes with it. At `Body` 0 no cover pass runs at all.
- **Bristle responses** — the delivery law applies instead: the dab attenuates ink and fixed by `(1 − a)` inside the bristle ink; there is no separate `Body` cover pass.
- **Scattering** — `Body` derives the scattering coefficient `S`, which rides the existing mobile and settled channels. The composite reconstructs each band with the Kubelka-Munk layer-over-background form; scattering is broadband (one scalar). `S = 0` is bit-identical. High `Body` both scatters and erases; low `Body` scatters without erasing — a semi-opaque glaze that lightens without destroying the pigment underneath. The white-gouache channel is retired.

## Bristle surface responses

Eight responses share one **surface engine** (the study surface): **Gouache, Acrylic, Impasto soft, Impasto hard, Chalk, Fiber soft, Solid Bristle** and **Solid paint**. They share the stroke-anchored tip sampler, the tip spacing law and the stable tip heading. **Pen 1B** keeps the Gouache physics and tip but stays on its own path (it is excluded from the shared surface engine).

- **Solid Bristle** is a dry, solid study surface: a per-pixel study mark, a study tip sampler, and a deterministic, phase-free motif — one path, size and direction always paints the same motif, and the ink is pressure-invariant. **Solid paint** is its knife-tip sibling (the Solid Bristle law bound to the Knife-paint-001 tip).
- **Solid Tuning** is the surface's calibration bag, stored in the paint-layer document and exposed in the floating Settings sheet's Medium panel:
  - *Surface law* — Film scale, Relief height, Shade lift, Cavity, Gloss
  - *Study sampler* — Along stretch, Tip alpha low, Tip alpha high
  - *Paper terms* — Paper depth, Body grain
  A change coalesces into one undo entry and one relight.

## Tip sampler (Render tab → Brush & tip)

- **Pressure size** — Solid Bristle's dynamic size: 0–500 px, default 200. At full pen pressure the footprint diameter grows by the row's amount on top of the Size-set base; a mouse (no pen pressure) paints the base exactly. Every other response is unaffected.
- **Tip blur** — pre-filters the tip mask before stamping (a soft stamp, not a smear).
- **Sampling** — multiplies the tip's along-stroke repetition (saturating at 5000).
- **Motion blur** — an arc smear along the stroke direction.

All four run linearly over their bands; the values are stored in the paint-layer document.

## Tip spacing

The Paint tab's mode row (recorded as one number, the tip offset):

- **Projection** — one full impression per stroke.
- **Brush** — the shipped tip stream (Sampling applies); the default.
- **Spray** — one whole-footprint impression per N document pixels of travel; the slider starts at the shipped look and its ceiling is the working canvas' larger dimension.

A response's landing bag can land a default mode/step (e.g. Impasto hard lands Brush mode, Impasto soft lands Spray 40).

## Stable tip heading and the corner tip law

- The tip's heading is stabilised so slow drawing does not flicker the tip rotation: a minimum-travel hold, a net-chord direction and a curvature floor. The cursor ring follows the same law, and the preview equals the render.
- **Corners** — the tip holds its heading into a corner and commits at the apex with a miter (look-ahead hold, span foreshortening in both surface arms, and a corner tip-noise fade). The brush never slows down for a corner.

## Stroke-layer laws

- **Opacity** — one global transparency for the transient per-stroke layer, shown inverted (100 = opaque, the default). The whole stroke is a uniform glaze (`aEff = A · cover_L`, no rim opening); live and committed pixels are identical (coefficient-space commit lerp).
- **Edge blur** + **Edge blur falloff** — soften the silhouette (reach band 4–16): the mask-confined minimum pair, product-gather commit. Byte-identical at 0.
- **Feather noise** + **Feather falloff** — the edge break-up threshold law: 0 = clean edge, 20 = the shipped base look, 40–100 = dense fine breakup; the falloff biases the opening. A neutral/extended shader permutation keeps the clean look byte-identical.
- **Fibers** — a drawn bristle trellis over the run lattice: **Fiber warp** 0–100 (default 100), **Fiber line** 0–70, **Fiber cells** 0–30, **Fiber value** 0–100. Fiber lanes scale the paint film (absorbance and `Body` scattering), never the cover.
- **Hold wet until Dry** — the live sheet never dries automatically: wet paint stays wet and mobile until the explicit **Dry** action (or a sheet commit) lifts the hold. The awake window while held is capped, so the simulation sleeps and the dense wet look freezes.

## Paint tab visibility law

The Paint tab shows only the rows the active **tool** and **medium** actually read — hiding a row never changes a stored value (every key stays in the medium records, the recorded stroke bag and the Reset write set):

| Context | Rows |
|---|---|
| Medium tool + Watercolor | Viscosity, Pigment, Water, Dry speed, Flow, Bleed, Edges |
| Medium tool + Gouache | Pigment, Pickup, Edge blur pair, Fibers, Dry speed, Feather noise pair, Emboss |
| Water tool | the fluid set (Viscosity, Water, Dry speed, Flow, Bleed, Edges) |
| Eraser | Lift |
| Fixed top section | Brush size, Grain, Opacity (bristle responses), Tip spacing mode |

## Persistence and replay

- Every per-stroke choice — response id, medium parameters, Viscosity, `Body`, Emboss, tip spacing, texture id and per-stroke texture rotation — is snapshotted on the stroke and travels through the payload codec, snapshots and every replay path; live paint, bake and replay rasterise identically.
- Document-level: the light and the Solid Tuning bag persist as optional additive fields; the light is part of the cache content fingerprint.
- Identity gates: neutral watercolor, `Body` 0, `S` 0, Emboss 0 and edge blur 0 all reproduce the pre-milestone render byte for byte.
