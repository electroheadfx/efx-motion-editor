---
spike: 012
idea: dry-bristle-hybrid
name: dry-bristle-hybrid
type: standard
validates: "Given the artist's interactive natural-bristle reference study (gitignored; working copy `brush-demo/`) as the base — its live canvas, sliders, demo strokes, paper contact and surface laws — with the 011 committed prototype (sha256 0ad41e8f…) as the reference look and the earlier 011-based prototype as the labelled control, when (3) the tip stroke (study control arm) and the tip-seeded hybrid sweep (the sampled tip seeds the clumps' position / width / load; a hair/chunk accumulation is swept in arc space; no per-dab tip stamp) are painted on the same canvas, (1) the relief/emboss/lighting amplitude is calibrated between 011's timid emboss and the study's aggressive one, and (2) the paper grain inside the stroke body is strengthened through naturalDryContact + burial with one tooth driving deposit and relief, then the artist picks on the canvas a look that holds the 011 anisotropy gate at like-for-like width (acAlong 0.882 / acAcross −0.127), chunk/streak continuity, per-stroke seeded determinism and the 009/010 identity digests, and the port is costed"
verdict: OPEN (2026-12-05) — study-base pass built; artist pick pending
related: [007, 008, 009, 010, 011]
tags: [webgl2, acrylic, bristles, strands, grain, dry-brush, relief, emboss, paper-grain, tip, hybrid, study-base, spike-012]
---

# Spike 012 — Dry-bristle hybrid

**Status: OPEN (2026-12-05).** A new investigation, opened on spike 011's
handoff verdict, **base-corrected on 2026-12-05 (artist-directed)**: the work
builds on the artist's interactive natural-bristle reference study, not on
the 011 prototype. The spike's working copy is the **tracked clone** at
`brush-demo/` (sources in git; `assets/`, `node_modules/`, `dist/`
gitignored); the artist's original study (gitignored) keeps the same UI
changes at the artist's direction. The 011-based prototype built earlier in this spike is kept as
a **labelled control** (`prototype-011-control.html`) — the wrong-base pass,
recorded, not developed further. No agent renders, no images, no engine/app
changes, no dev server, no push.

## What This Validates

Can the **study's live brush** — the sampled tip stroke and the paper/relief
surface it already ships — take on the **dry-bristle structure** through a
**tip-seeded hybrid sweep** (clumps seeded by the sampled tip; a hair/chunk
accumulation carried in arc space; no per-dab tip stamp), while the surface
amplitude is calibrated between 011's timid emboss and the study's aggressive
one and the paper grain is strengthened **inside the stroke body**, at
**like-for-like stroke width** (reference pink = 134 px inked), holding the
**011 anisotropy gate** (acAlong 0.882 / acAcross −0.127), the artist's
**visual pick on the canvas**, per-stroke seeded determinism and the 009/010
identity digests — with a **costed port plan**?

## Why this spike exists

Spike 011 closed **PARTIAL** (2026-12-05): the forward arc→pixel grain sweep
reached the artist's reference **strand signature** — recorded prototype runs
read acAlong 0.831–0.838 / acAcross −0.135…−0.106 against the reference's
0.882 / −0.127 at 134 px inked — but the **dry-bristle character** did not
arrive through that law. The missing qualities are exactly the ones the
artist's study isolates:

1. the study's **surface law** (film + buried paper tooth, ±1/±2 px normals,
   wide diffuse, 8-direction occlusion, hue-tinted shadow, flat-paper-subtracted
   gloss) against 011's timid emboss;
2. **paper grain on the brush** (`naturalDryContact` + burial): the tooth
   starves thin paint and coverage buries the tooth — but the grain must also
   read **inside** the stroke, not only at its silhouette;
3. the **tip as a clump source**, not a per-dab stamp.

## Base and law source

### The study is the base (artist-directed, 2026-12-05)

The artist's original study (gitignored): an independent Preact + WebGL2
reimplementation of a **natural oil bristle brush**, derived from a reference
WGSL with REA. The **interactive canvas is the evaluation surface**: the
artist paints directly, tunes the sliders, and judges each pass there. The
study keeps its engine (`src/engine.js`), surface pass (`src/renderer.js`),
paper tooth (`src/noise.js`), UI (`src/app.jsx`), demo strokes, paper contact
and surface laws.

| artifact | identity |
|---|---|
| `brush-demo/` | the spike's **working clone** of the study (same sources; the spike changes live here) — sources tracked, `assets/` (tip), `node_modules/`, `dist/` gitignored |
| the artist's original study (gitignored) | keeps the same UI changes at the artist's direction — not the spike's tracked record |
| `brush-demo/dist/index.html` | the self-contained build handed to the artist (`pnpm build` in `brush-demo/`; no dev server) — **this is the page to open** |

### Reference look — the 011 committed prototype

| artifact | identity |
|---|---|
| `../011-grain-engine/prototype.html` @ `c4edbcce0` | 67,681 bytes · sha256 `0ad41e8f…` — the accepted 011 look |
| `grain-params-1337.json` | sha256 `d05647da…` — the accepted parameter record |
| `../011-grain-engine/checkpoints/prototype-accepted-1648.html` | sha256 `403d807f…` |
| `../011-grain-engine/checkpoints/prototype-accepted-1655-paper.html` | sha256 `63bdeb39…` |

The 011 working tree's **ragged-silhouette edit** (+368/−109 vs the committed
blob) stays in 011 **untested**; it is not carried here.

### The 011-based prototype — a labelled control only

`prototype-011-control.html` (101,705 bytes · sha256 `1a677131…`) is the
**wrong-base pass**: the 011 working-tree prototype plus the study surface
comparison (the `shading` modes and the lit-energy / mean-|shade| readout). It
is recorded as a control; **do not develop further in it**. Its axis-1 panel
remains readable for the surface comparison.

### Law source caveats — the study is not ground truth

- no wet colour pickup and no mixing;
- no pressure dynamics (`PRESSURE` is a constant 0.65);
- the film height is a visual film, not conserved paint mass;
- procedural hash strands, not the app's per-brush strand table;
- fixed 1440×900 canvas, single layer, no undo/export.

**The reference tip asset is not copied into tracked files.** `assets/tip.png`
(474×910 alpha) stays out of git; the study references it and the spike
records only the reference.

## The three axes — built on the study base

### Axis 3 (first pass, the structural gap) — the hybrid stroke mode

The study gains a second stroke arm. **Trace mode: `Tip stamp (study)` |
`Hybrid sweep`.** The tip stamp stays the **control arm**, untouched.

The hybrid law (ported from 011's forward sweep, selected against the rejected
roads):

1. **The sampled tip seeds the clumps.** The tip's alpha is thresholded at the
   study's contact law (`smoothstep(0.005, 0.22, alpha)`), averaged along the
   travel (48 samples) and binned across the width (128 bins). Each contiguous
   run above 0.10 is a clump with a **position, width and load straight from
   the tip**. Real-tip probe (474×910, size 120): **7 clumps**, centres
   −38.1…+54.6 px, widths 2.0–23.3 px, loads 0.49–1.04, 1–10 hairs each. The
   clump count is capped at 48 by merging the narrowest run into its tighter
   neighbour (no holes where the tip did cover). If the tip is disabled or
   yields fewer than two runs, 011-style heavy-tailed lanes are the fallback.
2. **Hairs inside a clump**: blue-noise offsets (Poisson disk, min distance
   0.45 × hair pitch), each with its own wind (`windK`/`windPh`), drift phase,
   entry arc and depletion factor — all drawn from the stroke seed.
3. **Arc-space sweep**: the stroke walks the pointer polyline at a fixed
   0.5 px arc step; at every sample each clump stamps its across band with a
   Gaussian along-kernel (σ = 0.95 px, normalised so a pixel is painted once by
   the hairs that passed over it). The band is the sum of the hairs' footprints
   at that arc.
4. **Epochs**: each clump's band is precomputed every 8 px of arc and linearly
   interpolated — the hairs' tangential drift and wind live in the epochs, so
   no comb beats against the pixel grid. **One normalisation per clump**
   (analytic hair-load sum), so the entry taper is not renormalised away.
5. **Lifetime**: clump entry fade, gentle depletion `exp(−k·arc/ lifePx)`
   (life grows with the study's Length slider), rim fade from the clump's
   across position. The 011 exit laws that need the stroke's total length
   (exit fray/narrowing, dropout) are **not** carried in the live prototype —
   the stroke end is the sweep's natural stop; record this as a port decision.
6. **Deposit**: the study's contact / optical / film laws deposit the sweep at
   pixel centres (`added = carry · contact · rate · gLoad · band · a · norm ·
   gain`), so the hybrid lives on the same canvas and under the same paper laws
   as the control arm. **No per-dab tip stamp in the hybrid** — the stamp
   arrays are never used; there is no 009 weld.

Hybrid dials (UI): **Hair pitch** (1.2–5 px), **Sweep flow** (0–2, the deposit
gain), **Depletion** (0–1).

### Axis 1 — relief / emboss / lighting amplitude

The study's surface law is kept and its amplitude is made a **choice**, not a
family. Three presets re-shade the **same painted strokes** instantly (params
re-draw the canvas), plus live dials:

| preset | relief px | shade lift | shade clamp | cavity | gloss |
|---|---|---|---|---|---|
| 011 timid | 0.12 | 0.35 | 0.72…1.26 | 0 | 0 |
| hybrid | 0.30 | 0.50 | 0.66…1.34 | 0.035 | 0.03 |
| study (aggressive) | 0.50 | 0.70 | 0.55…1.45 | 0.07 | 0.06 |

Dials: Relief height (0–8 px), Shade lift (0–1.4), Cavity (0–1), Gloss
(0–1.5), Light angle (0–360°). The shade floor/ceiling are uniforms
(`uShadeFloor` / `uShadeMax`) set by the preset; the surface law itself is the
study's (±1/±2 px central differences, wide diffuse normal mix 0.8, 8-direction
groove occlusion at radii 3/7 px, hue-tinted shadow, flat-paper-subtracted
Blinn gloss). **The artist picks on the canvas.**

### Axis 2 — paper grain inside the stroke body

The study already ships `naturalDryContact` + burial. The pass strengthens the
grain **inside** the body without a second tooth:

- **Deposit**: after the burial lifts the mean gate, a body term keeps starving
  the hollows: `gate *= 1 − bodyGrain · 0.5 · (1 − smoothstep(0.12, 0.75,
  tooth))`. At `bodyGrain = 0` the study law is reproduced exactly.
- **Relief**: the paper relief no longer disappears under the film down to
  zero: `paperAt = tooth · paperDepth · 6 · max(exp(−h · 400), bodyGrain)`. The
  tooth keeps a floor of its bare amplitude under the paint — the grain reads
  inside the stroke, not only at the silhouette.

One tooth array (CPU deposit) uploaded once as the same GPU texture (relief):
contact and relief cannot drift apart. Dial: **Body grain** (0–1, default
0.35; 0 = the shipped study law). Deposit changes apply to new strokes; the
relief floor re-shades immediately.

### Per-stroke seeded determinism

`Math.random()` is gone from the engine. Every stroke gets a 32-bit seed:

```
seed = (imul(baseSeed ^ 0x9e3779b9, 0x85ebca6b) ^ imul(strokeIndex, 0xc2b2ae35)) >>> 0
```

The UI carries a **Seed** field (default 1337); the stroke readout shows the
per-stroke seed hex and the clump count. `reset()` restarts the stroke
sequence, so a demo replays byte-identically. The seed enters integer hash
cells (mulberry32 / `hash1(x, seedInt)`); a 0..1 float seed is invisible, as the
009 rule requires.

### In-page gate measurement

**Measure ink band** reads the composited frame (the artist's click; no agent
render) and reports the 011 gate numbers on the ink mask, with the definitions
ported verbatim from the 011 prototype / spike 010's `measure-band.mjs`
(R1 = 2, R2 = 6, MAXLAG = 8, the 8 %/20 % core-window insets, ink = mean RGB
< 240): **ink height** (like-for-like width; target ≈134 px), **acAlong**
(0.882), **acAcross** (−0.127), paper fraction.

## Gates

| gate | bar | status / method |
|---|---|---|
| **artist's visual pick** | the acceptance gate; a numeric pass alone is not acceptance | **pending** — paint both arms on the canvas, flip surface presets, tune body grain |
| **011 anisotropy gate** | like-for-like width (reference pink 134 px inked) + acAlong 0.882 / acAcross −0.127 (pink), 0.818 / −0.156 (blue) on the ink-masked band field | in-page **Measure** button (same definition); artist paints a ≈134 px stroke |
| **chunk accumulation / continuous streaks** | no K-strokes pasta, no chunk seams; the streaks are continuous where the reference is continuous | artist on the canvas; the epochs + one normalisation + along kernel are the mechanism |
| **per-stroke seeded determinism** | `Math.random()` replaced; the per-stroke seed rides the record; replay byte-identical; a 0..1 float seed is invisible | **PASS (probe)** — `probe-hybrid.mjs`: hybrid and tip replays byte-identical in px/ph, reset() replays identically, a different seed re-patterns |
| **tip seeds the clumps** | position / width / load come from the sampled tip | **PASS (probe)** — synthetic stripes yield 4 matching clumps; the real tip yields 7 clumps and a depositing stroke (`probe-tip-seed.mjs`) |
| **009/010 neutral identity digests** | flag off → acrylic `1379f37c / 5572b9d4 / f3726c85 / f015702d`; watercolor `acd8c77f / 00c17168 / 9fc6aa60 / 7f317f48` | untouched by this spike (no engine/app changes); the port must reproduce them with the flag off |
| **costed port plan** | the `gl.ts` geometry path stays **stage 1**: one full-screen-triangle path (2-float attribute, no index buffers, no `drawElements`), so the sweep needs a ribbon mesh or an explicit multi-hit loop; cost the stages, do not start the port | below |

## Rejected roads — carry over, do not re-derive

`009 §8` and `011 PROOF §8`:

- the 008 tip-advected fibre field;
- replay-time strips / K-strokes;
- instanced quads;
- a per-strand table alone;
- native-bristle narrow profiles as a shortcut;
- scaling `cover`/`coverage` by a fibre factor;
- the Fibers trellis on (strand mode runs lanes off);
- the 31-lane comb at 4.08 px (corduroy);
- the 72-hair random bundle (spaghetti);
- the stratified hair lattice (moiré);
- the grid-noise tooth (hatch);
- the per-hair relief (moiré);
- the inverse pixel→arc map (the focal fan);
- the nearest-neighbour profile lookup (spokes in the coverage);
- the square box tooth filter (blocks);
- the per-grain end arc (sunburst);
- the per-grain independent undulation phase (crossing channels).

## Guards

- **No agent renders, no image generation, no CPU shader twin, no dev server.**
- `packages/efx-watercolor` and `app` are untouched.
- The artist's original study remains gitignored; the spike's tracked
  `brush-demo/` clone holds sources only — `assets/` (the tip),
  `node_modules/` and `dist/` are gitignored. **Do not copy the reference tip
  asset into tracked files.**
- No push.

## Stop condition

The artist **rejects the hybrid look after the three axes**, or the port needs
a **geometry path the engine cannot carry** — **record and stop**. Do not
re-tune the rejected families.

## How to run

- **The study (the evaluation surface):**
  `open .planning/spikes/012-dry-bristle-hybrid/brush-demo/dist/index.html` —
  self-contained, no server (sha256 `7a7a21bf…`). Rebuild with `pnpm build`
  inside `brush-demo/`; the agent never starts the dev server. Paint on the canvas; switch **Trace
  mode**; flip **Surface** presets; tune **Body grain**; press **Measure ink
  band** after a like-for-like stroke.
  **Do not open `brush-demo/index.html`** — the Vite dev entry, not a build
  (fails with `main.jsx … ERR_FILE_NOT_FOUND`).
- **The 011 reference look:** `open ../011-grain-engine/prototype.html`.
- **The wrong-base control:** `open prototype-011-control.html` (record only).

## Investigation Trail

- **2026-12-05 — opened (011 base).** Base snapshotted from `c4edbcce0`
  (prototype byte-exact, params copied). Study law extracted into the three
  axes. No render, no image, no engine change.

- **2026-12-05 — wrong-base pass (now the labelled control).** Axis 1 was first
  built in the **011 prototype**: the study's surface law ported as a
  display-only pass with three shading modes (`emboss-011`, `study`, `hybrid`)
  and the lit-energy / mean-|shade| three-way readout; then re-based on the 011
  working tree (sectioned controls, height view, paper presets, seed 18107,
  pigment `#d818a1`, hot paper, az 316 / el 48.4). **This pass is the
  wrong-base pass**: the deposit was still the 011 body, so the dry-bristle
  structure could not be evaluated there. Frozen as
  `prototype-011-control.html`.

- **2026-12-05 — base corrected: the study is the base (artist-directed).**
  Work moved to the artist's original study (gitignored). The study keeps its
  interactive canvas, sliders, demo strokes, paper contact and surface laws;
  the earlier prototype is a control only. Sources copied to `study-src/`
  (no assets).

- **2026-12-05 — working copy cloned into the spike (artist-directed).**
  The artist's original study (gitignored) was cloned to `brush-demo/`; the
  clone is the spike's tracked working copy (sources only — `assets/`,
  `node_modules/`, `dist/` gitignored). The artist keeps the same UI changes
  in the original study. The probes read `brush-demo/src/engine.js`; the
  earlier `study-src/` snapshot stays as a source record only (not runnable,
  no assets).

- **2026-12-05 — axis 3 built (first pass).** The hybrid stroke mode: tip
  seeding (alpha runs → position/width/load), blue-noise hairs, 0.5 px arc
  sweep with an 8 px epoch profile, one clump normalisation, entry/depletion/
  rim, and the study's contact/optical/film deposit. The tip stamp stays the
  control arm. No per-dab stamp in the hybrid.

- **2026-12-05 — axes 1–2 built.** Surface amplitude presets + shade floor/
  ceiling uniforms (011 timid / hybrid / study) on the same painted canvas;
  body grain as a deposit body term + a paper-relief floor (`max(exp(−h·400),
  bodyGrain)`) driven by the one tooth.

- **2026-12-05 — determinism and seeding probes.** `probe-hybrid.mjs` (all 12
  checks pass: clump seeding from synthetic stripes, byte-identical replays,
  reset replay, seed re-patterning, hybrid ≠ tip, body grain active) and
  `probe-tip-seed.mjs` (real tip → 7 clumps → 49,224 inked texels). No
  rendering; CPU arrays only.

- **2026-12-05 — study rebuilt.** `pnpm build` → self-contained
  `dist/index.html` (243 KB). Artist evaluation pending.

- **2026-12-05 — solid-bristle presentation (artist-directed).** The spike
  artifacts and the working clone now present the study as the **Solid
  bristle** reference study; the sources, UI, reference notes and records
  carry no third-party product name. The clone's dist was rebuilt
  (243,094 B, sha256 `7a7a21bf…`). The artist's original study was not
  modified.

## Results

**Verdict: OPEN — artist pick pending.** The study-base pass is built; the
acceptance gate is the artist's live canvas judgment across the three axes.

Evidence in hand:

- **Determinism (probe, PASS).** Hybrid and tip strokes replay byte-identical
  in px/ph; `reset()` restarts the sequence; a different seed re-patterns the
  deposit; consecutive strokes use distinct seeds (`#705ca7b5`, `#378b55ea`);
  the stroke info carries the clump count. The study displays the per-stroke
  seed hex.
- **Tip seeding (probe, PASS).** The real sampled tip (474×910) seeds **7
  clumps** at size 120 — centres −38.1…+54.6 px, widths 2.0–23.3 px, loads
  0.49–1.04, 1–10 hairs — and the hybrid deposits 49,224 texels on a 700 px
  stroke.
- **Body grain (probe, PASS).** `bodyGrain` 0 vs 1 changes px and ph; the mean
  coverage drops from 0.0722 to 0.0700 in the probe stroke (the grain is a
  structural modulation, not a wash).
- **CPU prototype cost (Node, no render).** Hybrid ~700 px stroke, 120 px
  brush, synthetic 4-clump tip: **62.9 ms**; the tip stamp on the same path:
  **194.5 ms**. (Prototype CPU numbers only; the port cost is below.)
- **Identity digests.** Untouched — no `packages/efx-watercolor` or `app`
  change. The port must reproduce acrylic `1379f37c / 5572b9d4 / f3726c85 /
  f015702d` and watercolor `acd8c77f / 00c17168 / 9fc6aa60 / 7f317f48` with
  the flag off.
- **Anisotropy gate / continuity / the artist's pick.** Pending the artist:
  paint a ≈134 px stroke in each arm, press Measure, compare, flip the surface
  presets, tune body grain.

## Port plan (costed — do not start)

Stage order follows 011's plan structure. All costs are the study's measured
prototype numbers or structural counts; the engine cost is TBD at stage 6.

1. **Artist pick (this spike).** No cost. Accept only with a visual pick.
2. **Clump table from the sampled tip.** One off-line derivation per brush
   size: the tip profile at 128 bins × 48 samples, runs → clumps, hairs by
   blue-noise. Study cost: one-time, < 1 ms (observed in-page). Record: the
   clump table seed + per-stroke jitter. No record change with the flag off.
3. **Geometry path (the known risk).** `gl.ts` exposes exactly one geometry
   path: one full-screen triangle, a 2-float attribute, no index buffers, no
   `drawElements`. Two carry options:
   - **Ribbon mesh**: 2 vertices per arc sample per clump-lane edge + an arc
     attribute; the across profile in a 1D R32F texture (or analytic in the
     fragment) with a multi-tap along the arc. Memory for a 700 px stroke at
     0.5 px samples, 7 lanes: ~1,400 samples × 2 verts × ~16 B ≈ 45 KB — small;
     one extra draw path and one attribute.
   - **Explicit multi-hit loop**: keep the single triangle; the fragment
     evaluates the recorded stroke-space carrier rows (clump count and arc
     taps bounded; the study's band maths is the reference). No new geometry,
     but the per-fragment loop must be constant-bounded (target ≤16 clumps,
     ≤8 arc taps).
   Stage 1 of the port is this decision; the study does not force it.
4. **Record + replay.** Add `strokeMode`, `seedInt` (integer cell), clump
   seed/jitter, hair pitch, depletion, sweep flow and the arc interval to the
   stroke record. Replay re-derives clumps and re-runs the sweep. Flag off →
   byte-identical neutral digests (above). The study's probe is the
   determinism contract (px/ph byte-identical).
5. **Live preview ↔ committed parity.** The sweep runs in the live pass;
   commit re-runs the same law. The study already uses one code path for
   incremental and final deposits — the port must keep live = committed
   (pixel-diff gate).
6. **Self-overlap and the gates.** Measure the anisotropy gate on the
   ink-masked band field at like-for-like width (the definition is ported in
   `brush-demo/src/measure.js`); continuity is the artist/eye gate; body grain and
   surface amplitude ride existing uniforms.
7. **Packaged-build cost.** Measure on the packaged app: new passes/draw calls
   (target: one stroke pass, no new targets), stroke time at 1080² and 2K,
   and target bytes. The study's CPU numbers (hybrid 63 ms, tip 195 ms per
   700 px stroke in Node) are a reference for the deposit maths, not a GPU
   prediction.

Known non-portable parts: the study's CPU deposit (the engine is GPU), the
study's visual film (the engine's carriers own thickness), and the 011 exit
laws that need the stroke's total length (a port decision recorded in axis 3).
