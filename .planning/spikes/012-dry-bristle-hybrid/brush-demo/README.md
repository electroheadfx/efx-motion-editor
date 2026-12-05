# Solid bristle study

Preact + WebGL2 reimplementation of a **natural oil bristle brush**. The demo
reproduces two reference works: the ochre dry-brush fan and the magenta
textured sweep.

Everything here was derived from a reference implementation — its paint
shaders, the natural-bristles pack and the sampled brush tip — inspected with
REA. This is an independent study; no third-party code is redistributed.

> This study is the spike's tracked working clone. It does not modify the
> application sources in `app/`.

## Contents

1. [Setup](#setup)
2. [Files](#files)
3. [Runtime flow](#runtime-flow)
4. [Stored defaults](#stored-defaults)
5. [How the brush works](#how-the-brush-works)
6. [How the tip works](#how-the-tip-works)
7. [How the paper works](#how-the-paper-works)
8. [How the emboss works](#how-the-emboss-works)
9. [Render loop](#render-loop)
10. [Spike 012 additions](#spike-012-additions)
11. [Tuning cheat sheet](#tuning-cheat-sheet)
12. [Known deviations](#known-deviations)
13. [Provenance](#provenance)

## Setup

Requirements:

- Node 18+
- pnpm (repo convention)
- a browser with WebGL2 float textures (`RGBA32F` colour, `R32F` height/grain)

From this folder:

```bash
pnpm install
pnpm dev      # Vite dev server, http://localhost:5173
pnpm build    # self-contained dist/index.html
```

`build.mjs` runs Vite and then inlines the built JS and CSS into
`dist/index.html`; `vite.config.mjs` raises `assetsInlineLimit` so the tip PNGs
become data URLs. The built page is one portable HTML file that opens directly
from disk, no server needed.

`index.html#fan` (or `dist/index.html#fan`) starts the golden fan demo instead
of the magenta sweep.

The canvas buffer is fixed at 1440 × 900. CSS scales it to the page; pointer
coordinates are mapped through `getBoundingClientRect`.

## Files

| Path | Role |
| --- | --- |
| `src/engine.js` | CPU paint engine: stroke walking, bristle profile, paper-gated deposition |
| `src/renderer.js` | WebGL2 surface pass: film + paper relief, directional light, gloss |
| `src/noise.js` | Integer-avalanche value noise and the two-octave paper tooth |
| `src/app.jsx` | Preact UI, stored presets, demo wiring, render loop |
| `src/measure.js` | Ink-band measurement (the 011 gate definition, ported) |
| `src/demo.js` | Reference stroke paths and the rAF stroke driver |
| `src/main.jsx` | Preact entry point |
| `assets/tip.png` | Sampled bristle tip, `tips/0.png` from the pack (474 × 910 alpha) |
| `assets/tip-preview.png` | Tip preview shown in the side panel |
| `build.mjs` | Vite build plus single-file inlining |

## Runtime flow

```
pointer / demo stroke
      │  begin() → moveTo()* → end()
      ▼
  engine.js ── dab spacing = 1 % of the brush diameter
      │       tip mask × bristle profile × paper-contact gate
      │       optical colour + slowly growing film height
      ▼
  px    RGBA32F   premultiplied pigment + coverage   (colour)
  ph    R32F      film height 0..1                    (relief)
  tooth R32F      paper grain, rebuilt on scale change
      │  float upload (nearest)
      ▼
  renderer.js ── surface = film height + buried paper tooth
                 directional light + groove occlusion + hue-tinted shadows
      ▼
    canvas 1440 × 900
```

The CPU deposits paint; the fragment shader only shades the stored buffers.
Colour comes from `px`, relief from `ph` — the same split the app uses.

## Stored defaults

`src/app.jsx` holds the tuned presets. `MAGENTA_BRISTLES` is the initial brush
(the stored panel values from the reference session) and `PAPER` the stored
canvas/lighting values.

### Brush (Magenta sweep)

| UI | Key | Value | Role |
| --- | --- | --- | --- |
| Size | `size` | 120 px | stamp width; along-travel length ≈ 0.521 × size; dab spacing ≈ 1.2 px |
| Opacity | `opacity` | 1 | multiplies tip contact |
| Bristles | `bristles` | 0.34 | virtual strand count `16 + 76·bristles` ≈ 42; ridge mix weight |
| Load | `load` | 0.43 | paint carry, dry-out life, viscosity body threshold |
| Drag | `drag` | 1 | how strongly bristle ridges survive (low drag levels the paint) |
| Viscosity | `viscosity` | 0.94 | deposit rate and wet edge body |
| Length | `length` | 0.54 | dry-out distance |
| Dryness | `dryness` | 0.26 | raises the paper-contact threshold, shortens life |
| Flow jitter | `flowJit` | 0.86 | per-dab flow break-up |
| Sampled tip | `tipStamp` | true | tip alpha mask instead of a soft disc |

Other presets: `DRY_BRISTLES` (ochre, Size 210), `FAN_BRISTLES` (Dry Bristles
reduced to Size 115), `ROUGH_BRISTLES` (Size 170, Load 0.75, Drag 0.6).

### Paper and relief

| UI | Key | Value | Role |
| --- | --- | --- | --- |
| Paper grain | `paperDepth` | 0.35 | contact threshold amount and emboss amplitude (× 6) |
| Grain scale | `paperScale` | 1.1 px | tooth frequency; rebuilt at the next stroke |
| Relief height | `relief` | 0.5 px | film height scaled × 100 in shading units |
| Gloss | `gloss` | 0.06 | specular amplitude (× 0.32) |
| Cavity | `cavity` | 0.07 | groove occlusion strength (× 2, clamp 0.5) |
| Light angle | `lightAz` | 89° | light azimuth; elevation is fixed at 40° |
| — | `shadeLift` | 0.7 | directional strength (panel 70) |
| — | `shine` | 33 | specular exponent (`12 + 0.7 × gloss 30`) |
| — | `paperColor` | #F9EFF4 | canvas fond |

Interior constants, ported from the app's panels and not exposed as sliders:

- brush spacing `1` → dabs every 1 % of the diameter (`SPACING_RATIO = 0.01`);
- Canvas contact: Paper contact 65 % (`PAPER_CONTACT = 0.65`), pressure 0.65
  (`PRESSURE`), light-touch cut 90 / cutoff softness 20 in the ported
  threshold shape;
- Paint lighting: direction 89°, elevation 40°, strength 70, gloss 30,
  shadow intensity 40, reach 20 (groove radii 3/7 px), softness 75 (wide
  normal mix 0.8);
- optical coverage gain 300 and film gain 0.45 (`OPTICAL`, `HEIGHT_GAIN`).

The demo's `cavity` slider represents the panel's shadow intensity; its stored
0.07 is gentle by design.

## How the brush works

### Stroke walking

`begin(x, y, params)` snapshots the parameters, builds the tip stamp for the
brush size, rebuilds the paper tooth if the grain scale changed, and places the
first dab with direction `(1, 0)`.

`moveTo(x, y)` walks each segment at

```
spacing = max(0.6 px, size × 0.01)
```

and places a dab each time the accumulated distance reaches it. The dab
direction is the segment direction. `arc` accumulates the walked distance and
the profile receives `arc / size`, i.e. travel measured in brush diameters.

`end()` flushes the last position, places a final dab, then — when the sampled
tip is enabled — one extra **lift dab** offset 0.35 × stamp length along the
travel direction. That lift dab reads the wet profile (`arc = 0`), flows at 0.9
and receives an optical gain of `4 + 4 × lift`; it leaves the saturated, porous
silhouette at the stroke end (the dry archipelago).

`stampTip(x, y, params, angle)` is the single-dab version used by the Tip stamp
button (lift 1.6).

### Bristle profile

`computeProfile` builds 256 bins across the stroke width for every dab:

- **Strand count**: `count = 16 + 76 × bristles`. For a width of `size` px,
  `strandsPerPixel = count / size`. When strands are denser than the pixel
  grid, `resolved = 1 − smoothstep(0.75, 1.5, strandsPerPixel)` fades the
  pattern out and `mixW = bristles × resolved` collapses the field to a wash.
- **Three strands per bin**: each bin samples the neighbouring strands
  `base − 1`, `base`, `base + 1`. Hash seeds give each strand a phase, a centre
  jitter and a width. `drift` is two sine components; `carried = max(0.4,
  1 + drag × 2 × drift)` — high drag preserves furrows, low drag levels them.
  The Gaussian width includes the pixel footprint:
  `sqrt(baseW² + strandsPerPixel² / 6)`.
- **Valleys**: `ridged = max(0, ridge)^1.2`, then
  `field = 1 − mixW + mixW × (0.16 + 0.98 × ridged)`; the 0.16 floor keeps a
  visible paper seam between bristle ridges deep into the stroke.
- **Dry-out**: `life = (1.6 + 5 × load) × (0.65 + length) × (1 − 0.35 ×
  dryness)` diameters; `baseAvail = exp(−(arc/size / life)^1.35)`. Each strand
  has its own life in `0.45..1.95 × life`. While the ridge is wet
  (`wet = smoothstep(0.15, 1.1, ridge)`), the strand's own availability wins;
  dried strands fall back to the global decay.
- **Viscosity body**: `body = 3 × smoothstep(0.45, 1, load) × viscosity`. A
  Gaussian shoulder at `|y| ≈ 0.86` of the half-width is boosted by
  `(1 + body × shoulder) / (1 + 0.15 × body)` — the wet edge bead of loaded,
  viscous paint. With Load 0.43 (< 0.45) it is inactive.
- **Result**: `profile[b] = field × (0.3 + 0.7 × avail)` and `tint[b]` is a
  per-strand brightness in 0.93..1.07.

The profile is recomputed for every dab from the arc, so the stroke dries
progressively instead of repeating one stamp.

### Deposit law

Per dab:

```
carry = 0.85 × initialLoad(load) × flow
initialLoad(L) = (0.045 × (1 − e^(−L/0.05)) + 0.955 × L^3.5) × 6.64 × 1.15
flow  = 1 − 0.3 × flowJit × rand          (0.9 on lift dabs)
step  = max(0.6 / size, 0.01)
rate  = 0.6 × (0.7 + 0.3 × viscosity)
```

Per stamp point:

1. **Tip contact**: `tip = smoothstep(0.005, 0.22, alpha)`.
2. **Paper gate** (next section): `gate`.
3. **Contact**: `contact = tip × gate × opacity`.
4. **Deposit**: `added = carry × contact × step × rate × profile`.
5. **Optical coverage**: `od = added × 300 × liftGain` (lift gain 1 for dabs,
   `4 + 4 × lift` for lift dabs), `optical = 1 − e^(−od)`; the Taylor form is
   used below 0.5 for precision.
6. **Colour**: premultiplied bilinear splat over the 4 nearest pixels,
   `px = pigment × tint × optical × w + px × (1 − optical × w)`.
7. **Height**: `Δh = min(1 − h, added × 0.45)`, written to the **nearest texel
   only** — the GPU writes one texel per fragment, and bilinear spreading would
   erase the grain we want to emboss.

Sub-pixel jitter per dab (uniform, ±0.55 px along, ±0.175 px across) breaks the
alignment of the porous tip with the pixel grid. Successive dabs land on
different phases, so the along-average keeps granular speckle instead of
collapsing into smooth bands.

Colour saturates optically; height accumulates much more slowly. The tooth that
gated the deposit is frozen into `ph`, so it stays embossed while the colour is
already opaque.

### Demo strokes

`src/demo.js` defines the reference paths and a cancellable rAF driver that
spends 9 ms per animation frame per stroke:

- `goldenArc`: quadratic `(330, 800) → (560, 30) → (1210, 540)`, 660 steps.
- `goldenFan`: the same arc rotated about pivot `(70, 1010)` into 9 bands,
  0.09 rad apart, trimmed 2–4.7 % at both ends, 520 steps each.
- `pinkSweep`: quadratic `(200, 720) → (780, 280) → (1230, 540)`, 460 steps.

## How the tip works

- The tip is `tips/0.png` from the natural-bristles pack: a 474 × 910
  alpha mask, stored here as `assets/tip.png` (preview:
  `assets/tip-preview.png`).
- `engine.setTip(image)` draws the PNG into a 2D canvas, reads the alpha
  channel and keeps a `Float32Array` mask. RGB is ignored: the mask is
  geometric contact, not paint density.
- `buildStamp(size, useTip)` rasterizes the mask into a dab grid:
  - width across the stroke = `size` px;
  - length along the travel = `size × 474/910 ≈ 0.521 × size`;
  - the mask is sampled bilinearly at **LOD 0** (`u × srcW − 0.5`,
    `v × srcH − 0.5`), with `u` running along the travel and `v` across the
    stroke width;
  - stamp points with alpha ≤ 0.004 are culled;
  - the stamp is cached by `(rounded size, useTip)`.
- No box pre-filtering on purpose: the app samples level 0, and the porous
  alpha must survive. A mip or box filter turns the tip into a solid brush and
  removes exactly the texture the reference shows.
- The tip alpha is thresholded smoothly (`smoothstep(0.005, 0.22, alpha)`): the
  mask's mean alpha is about 0.127, so pores still deposit partially and let
  paper through, with no hard binary edge.
- If the tip is disabled or not yet decoded, the stamp falls back to a smooth
  radial disc (`1 − smoothstep(0.9, 1, r)`).
- The initial demo starts from the tip image's `onload`, so the first stroke
  already uses the sampled contact.

## How the paper works

### The tooth

`src/noise.js` implements an integer-avalanche value noise (multiplicative hash,
no sine): no diagonal correlation at large document coordinates. The tooth is
two octaves:

```
tooth(x, y) = 0.72 × vnoise(x/s, y/s)
            + 0.28 × vnoise(x/(3.5s) + 19.7, y/(3.5s) + 4.3)
```

Fine grain plus a slower undulation. It is built once per grain scale over the
whole canvas (`engine.ensureTooth`, triggered by `begin`), stored in a
`Float32Array` and uploaded to a single-channel `R32F` texture. The CPU
deposition gate and the GPU emboss read **the same values** — the shader never
re-hashes, so contact and relief cannot drift apart.

### Contact law

Ported from the reference's paper-settings branch of `naturalDryContact`:

```
paperAmount = clamp(paperDepth / 0.35, 0, 2)
thr = clamp(paperAmount × (0.54 − 0.2 × pressure)
          + (dryness − 0.3) × (0.65 − 0.25 × pressure), 0, 0.78)
lo = thr − 0.09,  hi = thr + 0.12
raw    = smoothstep(lo, hi, tooth + min(0.65, h × 12))
buried = max(smoothstep(0.002, 0.02, h),
             smoothstep(0.05, 0.98, coverage) × 0.65)
gate   = raw + (1 − raw) × buried
```

with pressure fixed at 0.65. Three consequences:

- On bare paper, only tooth peaks above the contact plane accept paint: a dry
  brush starves in the valleys and leaves granular, broken strokes.
- The existing film raises the contact plane locally (`min(0.65, h × 12)`), so
  paint builds on paint.
- Once the support is stained, coverage opens the gate through `buried` (Paper
  contact 65 %): repeated passes fill the pits and the grain progressively
  disappears under the paint. This is the "paint fade with paper" both ways —
  paper starves thin paint, paint buries the tooth.

### Paper relief and colour

- `paperAt(frag, h) = tooth × paperDepth × 6 × exp(−h × 400)`: paper relief
  exists on bare canvas and under thin films; a film height of 0.01 already
  divides it by about 55.
- Colour modulation is subtle:
  `paperCol = paper × (0.976 + 0.035 × tooth)`, and the support receives
  `1 + 0.10 × (shade − 1) − 0.25 × occ` — a faint cast shadow where paint
  rises next to it.
- The grain-scale slider rebuilds the tooth at the next `begin()`; until then
  the existing canvas keeps the previous grain. Paper depth, relief, cavity,
  gloss and light angle re-shade immediately.

## How the emboss works

The surface pass (fragment shader in `src/renderer.js`) reconstructs a height
field per pixel:

```
surface(frag) = film × relief × 100
              + tooth × paperDepth × 6 × exp(−film × 400)
```

The × 100 turns the slider's px value into shading units: Relief 0.5 px gives
50 units at full film, while the paper relief tops out at 0.35 × 6 = 2.1 units.
Paint therefore dominates the relief, and the paper grain lives where the film
is thin or absent.

### Normals

Central differences of the surface at ±1 px and ±2 px:

```
n  = normalize(1.2 × (dx1, dy1, 1))                       display normal
nd = normalize(1.8 × mix((dx1, dy1), (dx2, dy2), 0.8), 1) diffuse normal
```

The wide diffuse normal (softness 75) keeps pixel grain from punching dark
holes while the several-pixel bristle ridges keep their full slope.

### Directional light

Uniform azimuth from the UI (default 89°), elevation fixed at 40°:

```
L = (cos 40° × cos az, cos 40° × sin az, sin 40°)
```

The flat plane is the reference: `shade = 1` on a flat surface. Slopes facing
the light rise, slopes away fall:

```
shade = 1 + 0.7 × (max(0, dot(nd, L)) − L.z)
```

clamped to 0.55..1.45 (strength 70).

### Groove occlusion

Eight compass directions, radii 3 and 7 px, weights `bias / j`. The bias
favours neighbours toward the light:
`bias = max(0.05, 0.35 + 0.65 × dot(dir, lightXY))`. Each probe measures how
much the film rises above the centre over that distance; the result digs the
bristle valleys:

```
shade *= 1 − clamp(cavity × 2 × occ, 0, 0.5)
```

With the stored cavity 0.07 the effect is gentle; the reference's groove
shadow stays readable without crushing the paint.

### Self-shadow tint

Shaded paint deepens in its own hue instead of going grey. With
`hue = pigment / max channel` and `chroma = 1 − min(hue)`, each channel gets an
exponent:

```
e  = 1 + 0.25 × chroma × 3 × (1 − hue)
sh = shade^e            (only where shade < 1)
```

Channels far from the dominant hue darken more, so magenta shadows stay
saturated and the emboss keeps the reference's colour.

### Gloss

Blinn specular with the display normal:

```
hv   = normalize(L + (0, 0, 1))
spec = max(0, dot(n, hv)^shine − hv.z^shine)
```

Subtracting `hv.z^shine` removes the highlight from flat bare paper. `shine` is
33 (Paint gloss 30 → `12 + 0.7 × 30`). The highlight is added as
`spec × gloss × 0.32 × coverage` with a faint warm tint, paint only.

### Composite

```
pig  = premultiplied colour / coverage
base = mix(paperCol × paperShade, pig × sh, coverage)
base += spec × gloss × 0.32 × coverage × (1, 0.98, 0.94)
```

CPU buffers are top-left row-major while `gl_FragCoord` is bottom-left, so each
`texelFetch` flips y once. All textures are `NEAREST`; the paint and height
buffers are uploaded as `gl.FLOAT` (`RGBA` / `RED`).

## Render loop

`app.jsx` runs one `requestAnimationFrame` loop:

- upload the tooth texture only when it was rebuilt;
- upload `px` and `ph` only when the engine is dirty;
- redraw when the paint changed **or** any parameter changed
  (`JSON.stringify` signature) — lighting and relief changes re-shade the whole
  canvas immediately;
- brush sliders are snapshotted at `begin`, so they only affect new strokes;
  paper relief/light parameters affect existing paint at once;
- grain scale rebuilds on the next stroke; brush size changes rebuild the stamp
  on the next `begin`.

Buffers are 1440 × 900: about 20.7 MB for `RGBA32F` paint, 5.2 MB for each
`R32F` buffer. The context is created with `antialias: false`,
`alpha: false`, `preserveDrawingBuffer: true` (the last one enables clean
screenshots).

## Spike 012 additions

Since 2026-12-05 this study is the base of spike 012 (`dry-bristle-hybrid`).
The sections above describe the original engine; these are the additions. The
artist evaluates on the canvas, and the built `dist/index.html` comes from
`pnpm build` (the agent never runs the dev server).

- **Trace mode — axis 3.** `Tip stamp (study)` is the original stroke, kept as
  the control arm. `Hybrid sweep` seeds the clumps from the sampled tip (its
  alpha profile across the width → contiguous runs give position / width /
  load), places blue-noise hairs inside each clump, and sweeps their bands in
  arc space (0.5 px samples, 8 px profile epochs, one normalisation per
  clump); the same contact / optical / film laws deposit it. There is **no
  per-dab tip stamp** in the hybrid. Dials: Hair pitch, Sweep flow, Depletion.
- **Surface — axis 1.** Three amplitude presets (011 timid / hybrid / study)
  plus Relief height, Shade lift, Cavity, Gloss and Light angle. The presets
  set `relief`, `shadeLift`, the new `shadeFloor`/`shadeMax` uniforms, cavity
  and gloss; existing paint re-shades immediately.
- **Body grain — axis 2.** The tooth keeps starving the hollows inside the
  paint body: the deposit gate is multiplied by
  `1 − bodyGrain · 0.5 · (1 − smoothstep(0.12, 0.75, tooth))`, and the paper
  relief keeps a floor under the film:
  `paperAt = tooth · paperDepth · 6 · max(exp(−h · 400), bodyGrain)`. One
  tooth drives deposit and relief; Body grain 0 reproduces the original law.
- **Seeded strokes.** `Math.random` is gone. Each stroke's 32-bit seed folds
  the UI Seed and the stroke index; the readout shows the seed hex and the
  clump count, and `reset()` restarts the sequence.
- **Measure.** `Measure ink band` reads the composited frame and reports ink
  height plus acAlong / acAcross with the 011/010 definition (ported in
  `measure.js`; R1 = 2, R2 = 6, MAXLAG = 8, ink = mean RGB < 240).

## Tuning cheat sheet

| Symptom | Turn |
| --- | --- |
| Too flat, no relief | Relief height up; Cavity up; Gloss up |
| Emboss too hard / dark | Relief down (0.5 px is soft); Cavity down (0.07) |
| Grain missing inside the paint | Paper grain up; Dryness up; Flow jitter up |
| Strokes too solid, no striations | Bristles up; Drag up; Load down |
| Strokes break up too early | Length up; Load up; Dryness down |
| Streaks dashed instead of granular | Flow jitter down |
| Edges too thin | Opacity up; Size up; Load up |
| Paint dries too fast | Length up; Dryness down |
| Grain appears only after a stroke | Expected: grain scale is rebuilt at the next `begin()` |

## Known deviations

- Wet colour pickup and mixing (the app's "colour pickup 35") are not
  simulated; paint always deposits the brush colour.
- No smudge, tilt, velocity or pressure dynamics: `PRESSURE` is a constant
  0.65.
- Film height is a visual film, not conserved paint mass.
- Bristle strands are procedural (hash-driven), not the app's exact per-brush
  strand table; they are tuned against the two references.
- The ochre presets are functional, but the palette was matched on the magenta
  reference; the golden fan can read slightly darker than the app.
- The tip is deliberately sampled at LOD 0; adding mip filtering would remove
  the porous grain.
- Fixed 1440 × 900 canvas, single layer, no undo/export.

## Provenance

- Reference brush implementation (Electron), inspected with REA: natural paint
  WGSL (`naturalDryContact`, paper height, surface pass `s00`–`s02`), the
  natural-bristles pack manifest and its `tips/0.png` (474 × 910).
- Tuned panel values from the reference session (Contact, Paint lighting,
  Paint, Canvas contact) are stored in `src/app.jsx`.
- Reference artworks: ochre dry-brush fan; magenta textured sweep on the
  #FAF0F5 canvas.

This folder is an independent reimplementation for study.
