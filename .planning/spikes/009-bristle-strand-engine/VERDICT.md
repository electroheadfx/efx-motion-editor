# Spike 009 — Verdict: bristle-strand engine

**Status: CLOSED (2026-12-04) — per-dab gather ceiling reached; a stroke-space
carrier is required (§18). 009a approved representation (b); 009b + 009d
delivered (2026-12-03). 009c (scale invariance) and 009e
(identity/parity/cost on the packaged build) are superseded — they are the
stroke-space carrier's gates now. No shipped change.**

**Base:** dev `328d97878` (2026-12-03). Workbench copy in `workbench/`
(gitignored); the patch is `patches/shaders.diff` + `patches/Engine.diff`.
**Reference:** `reference/brush-emboss.png` (the 007 image), crops
`reference/reference-{blue,pink}.png`.
**Side-by-sides:** `results/side-by-side.html` (009a),
`results/side-by-side-009b.html` (density + hairs + taper),
`results/side-by-side-009d.html` (illumination). Every number below is in
`results/*.json`.

---

## 0. Control-integrity gate (2026-12-03)

The mislabeled 008 control proved that a sheet can embed an arm that is not
the one its caption claims. Three rules now make that impossible:

1. **Effective config is echoed in every run JSON.** The root carries the
   requested URL, the engine params, the strand defaults and the 008
   module-load flags as the module RESOLVES them (`tipmode=stroke|dab`,
   `tipalong=arc|shipped`, `tipwrap=repeat|clamp`, `tipfilt=off|max`,
   `tipL=150`). Every run additionally carries its own applied `config`
   (`flavor`, `params`, per-scene colour/mutation/texture/size, and the
   applied strand object with count/fill/edge/valley/wander/seed/hair/end/
   tap/spec).
2. **Every control asserts its known signature.** The probe writes a
   `signature` per refscene arm and per props run, and `signaturesOk` in the
   refscene root: baseline = Fibers 70/30 + strand not applied; candidate =
   strand on + paper < 0.35; tip = effective `tipmode=stroke` + paper
   0.40–0.65 + sparse lanes (≤ 15 ridges, pitch ≥ 5 px).
3. **`probe/make-sheet.mjs` aborts the sheet on any mismatch.** It requires
   the embedded signature to pass and to match the card's arm, re-evaluates
   the signature independently from the run's config + metrics, and refuses
   to write if anything fails or the config echo is missing. Every card
   caption prints the arm and its effective config.
   Proven in both directions: a card claiming baseline with a tip JSON
   aborts (arm mismatch); a hand-edited tip JSON whose paper reads 0.9 while
   its embedded signature still passes aborts on the re-evaluation. Neither
   wrote an HTML file.

---

## 1. The winning representation

**(b) — an arc-length 1D strand field with clump identity.**

A **clump** is a contiguous group of the engine's existing `1 × count`
bristle lattice. Its identity is the clump index; its centre carrier row
supplies load, paint, pickup and value jitter. The field is evaluated in the
shipped `gatherBristle`, per dab:

```
s   = (uAlongPx - q.y · uHalfWidthPx) / uHalfWidthPx      // pixel arc, 008's minus form
xc  = base(c) + jitter(c) + wander(c, s)                  // clump centre
Pc  = 1 - smoothstep(0.92, 1.0, |across - xc| / halfW)    // cross-section
body = max over c-1,c,c+1 of  Pc · start(c, s) · load(c)  // union + per-clump load
```

- `uProbeStrandCount` clumps across the brush (13 blue, 31 pink in the
  reference renders), each `fill` (0.86) of the clump pitch wide.
- The **union (max)** is the merge: converging clump centres close the gap;
  diverging ones split. It is order-independent — no draw-order overdraw.
- The **start taper** is a per-clump staggered ramp; the **end taper** is a
  per-clump offset of the existing takeoff frontier (only the exposed end
  survives; running dabs repaint).
- The **sheen** is the clump cross-section, `strandH`, written to the relief
  field; the display's wider central difference reads the ribbon slope.

The law lives behind a **probe variant**: `bristleGatherSource(extended,
probe)`, `bristleReliefProbeFS`, `displayProbeFS`, selected in JS when
`probeStrand.on > 0`. The shipped neutral/extended/display programs are the
pre-change source verbatim (the neutral gate proves it).

## 2. Expressibility matrix (gate 1)

| Property | (a) replay-time strips | (b) arc-length field | (c) per-strand targets | (d) instanced quads |
|---|---|---|---|---|
| **Per-strand load** | Attribute from the **final** carrier state; the along load/pickup history is not in the geometry record. **Fake for replay** (an earlier arc cannot be reproduced). | **Real.** Each clump samples its carrier row (`state.x`) at every dab; the load is the carrier's own depletion. Measured: dry 0/load 100 vs dry 50/load 50 → paper 0.156→0.235, relief 0.229→0.045, end ratio 0.284→0.028. | **Real in the table** (load per arc sample), but the table is storage; it still needs a rasterizer. | **Real** per dab (instance attributes from the carrier). |
| **Start/end taper** | **Real** geometry (width→0 per strip), but the sheet's earlier dabs must not survive the shorter strands — the strip must be the only deposit (a separate path) or a layer merge. | **Real.** Per-clump start ramp (start width ratio 0.083) and per-clump end stagger on the takeoff frontier (end ratio 0.028–0.284). | **Real in the table**; needs the rasterizer. | **Real** geometry. |
| **Merge/split** | **Fake.** Strips composite source-over in draw order; overlapping strips are not one ribbon. This is 007's K-strokes "pasta" failure (2.4–15 s/stroke, artist-rejected). | **Real.** Union of clump profiles + per-clump wander. Measured ribbon count 3–18 across a stroke, below-median fraction 0.294–0.346. Order-independent. | **Not in the table** — merging is a composite rule the table does not have. | **Fake**, same draw-order overdraw unless the fragment evaluates all strands (= the field). |
| **Strand-level sheen** | Per-vertex normal is available, but the sheet display reads a height field; it needs a new normal/height channel and a display term. **Not real in the shipped display.** | **Real mechanism.** `strandH` (the clump cross-section) drives the relief; the display's wider tap reads the slope. Measured |shade| p95 20 / max 49 on blue; pink max 255 in sparse texels. The **magnitude** is 009d's bake-off. | Same as (a): needs a new channel/term. |
| **Live/parity fit** | Stroke-end only; live preview is a second pipeline (or the shipped engine). | Per-dab incremental in the same passes; the sheet and the stroke layer read the same gather. Structure preserved on the layer path. | Per-dab table write (new target) + a sheet warp or a per-dab raster; no live path without (a)/(d). | Per-dab geometry; live possible; draw count scales with clumps × dabs. |

**Verdict.** (b) is the only candidate with all four real in the shipped
per-dab pipeline and an order-independent merge. (a)/(d) fake the merge by
draw order (the 007 failure) and lack a display sheen channel; (c) is a
storage scheme that still needs (a) or (b) to composite. The artist's
condition — "(b) wins only if all four are real in it" — is met, with the
sheen **magnitude** explicitly deferred to 009d.

**Why (a)/(c)/(d) are not rendered.**
(a) **fails replay determinism**: the per-arc carrier history (load, pickup,
pigment mix) is not in the geometry record, so a strip built at stroke end
cannot reproduce an earlier-arc bake. (c) **is not a representation**: it has
no sheet-space composite, so it cannot paint the look without (a) or (b); it
is a storage scheme. (d) **passes replay determinism on paper** (per-dab
instances from the carrier) but was **not built**: it fakes the merge by
draw-order overdraw — exactly 007's rejected K-strokes pasta — so it fails
the gate-1 requirement that all four properties be real, and it adds a
geometry channel whose sheen still needs a new display term. Building it
would re-express (b)'s strand law through extra draws and could not win the
bake-off; the artist can request the (d) render at this review if the visual
proof of the merge failure is wanted.

## 3. Identity, determinism (gate 4)

All at 512², blue scene, paper seed `0xc0ffee`, dry 0 / load 100, Fibers 0.

| Case | Digests (transparent / white / cover / relief) | Result |
|---|---|---|
| Neutral, acrylic, strand off, baseline | `1379f37c / 5572b9d4 / f3726c85 / f015702d` | — |
| Neutral, acrylic, strand off, candidate | same | **byte-identical** |
| Neutral, watercolor, baseline | `acd8c77f / 00c17168 / 9fc6aa60 / 7f317f48` | — |
| Neutral, watercolor, candidate | same | **byte-identical** |
| Strand on, run A | `024fa2fd / 004e2810 / 65ef8fb6 / 96f38e7d` | — |
| Strand on, run B (replay) | same | **replay identical** |
| Strand off, candidate | `ed7b4943 / ae1a467d / c1292390 / 3de546b0` | **= baseline** (flag-off identity) |
| Strand on, other mutation + seed | `543bff09 / 39c4b3b8 / 2e8cf6dc / 2865e925` | differs (per-stroke variation) |

**Seed finding.** `hash21` truncates its argument to integer cells. A 0..1
per-stroke seed is invisible (`0.37` and `0.73` produce identical bytes).
The probe scales the seed into the cell (`floor(seed·256 + k)`) and the
varied run re-patterns. The shipped law must record the seed with the same
scaling; deriving it from `uDisplaceSeed` (008's pattern) needs no new RNG.

**Parity (live vs committed).** The stroke-layer path at Edge 0.001 and the
sheet path, same stroke: the layer's own law scales the film by `aEff`
(Body 85 `cover_L`): measured `scaleDark 0.9657`, `reliefScale 0.9245`. The
**structure** is preserved — ridges 6 @ 12.83 px on both, paper 0.156 →
0.161, relief peak 0.2286 → 0.2114. The normalized residual is p95 3.62 /
max 59.73 on the white film and p95 1.935 on the relief, concentrated on
partial-cover valley edges (the merge's `aEff` weighting on a field with many
edges). The live display and the merge share the same `layerAEff` expression
by construction (007 §5); the UAT row below is the visible check.

## 4. Cost and lifecycle (gate 5)

Blue scene, one stroke, 149 dabs; baseline (Fibers 0) vs candidate (strand,
Fibers 0). Same params otherwise.

| Sheet | Draws | Targets | Target bytes | Evaluated texels | Per dab | Baseline ms | Candidate ms |
|---|---:|---:|---:|---:|---:|---:|---:|
| 256² | 1,825 | 4 | 1 MiB | 38,950,172 | 261,410 | 76–86 | 109–118 |
| 1024² | 1,825 | 4 | 16 MiB | 233,789,774 | 1,569,059 | 88–89 | 118–120 |

- **No new draw, target, pass or texture.** The field runs inside the
  existing gather consumers; the cost is fragment math. The candidate is
  **+34–42 %** stroke time under SwiftShader (software); the real GPU should
  be cheaper — re-measure on the packaged build.
- **Incremental per dab.** The sheet, the stroke layer, the cover layer and
  the relief all read the same probe gather. No stroke-end batch, no
  ordering pass.
- (a): stroke-end only, one draw per clump per stroke; the live preview is a
  second pipeline. (c): a new `N × arc` table (~127 KB for 31 × 1024 × 4 B)
  plus a sheet warp. (d): `N clumps × dabs` ≈ 1.9k–4.6k draws vs 1,825.
  These are structural costs; none is built.

## 5. The four properties, measured

Blue scene, dry 0 / load 100 vs dry 50 / load 50, fill 0.86, wander 0.05:

| Arm | Ridges @ pitch | Paper | Start ratio | End ratio | Ribbon count | Relief peak | |shade| p95/max |
|---|---:|---:|---:|---:|---|---:|---|
| dry 0 / load 100 | 6 @ 12.83 | 0.156 | 0.083 | 0.284 | 3–18 (below 0.294) | 0.2286 | 20.0 / 49.0 |
| dry 50 / load 50 | 7 @ 10.86 | 0.235 | 0.083 | 0.028 | 4–18 (below 0.346) | 0.0454 | 13.3 / 34.7 |

- **Load**: the carrier's per-clump load drives the thinning/dropout; the two
  arms differ in paper, relief and end taper.
- **Taper**: the start ratio 0.083 is the staggered ramp; the end 0.028–0.284
  is the per-clump takeoff stagger (the exposed frontier only).
- **Merge/split**: the ribbon count varies 3–18 across the stroke; ~30–35 %
  of columns sit below the median count.
- **Sheen**: the display's wider tap (2 texels) and probe gate 0.02/0.12,
  gain 2; the blue tops at 49/255, the pink at 50/255 |shade| with sparse
  luma 255. The multiplicative display ceiling is the 009d gap, now closed
  for the sheet/white display by the additive glint (§6c).

## 6. Reference-matched side-by-side (gate 2)

`results/side-by-side.html`; the numbers:

| Run | Ridges @ pitch | Paper | Luma p5/p50/p95 | |shade| p95/max | Relief peak |
|---|---:|---:|---|---:|---:|
| Reference blue | 13 @ 12.4 | 0.027 | 31 / 69 / 252 | — | — |
| Baseline blue (Fibers 70/30) | 20 @ 3.85 | 0 | 85 / 119 / 161 | 15.3 / 33.3 | 0.212 |
| **Candidate blue (strand)** | **6 @ 12.83** | **0.156** | **56 / 74 / 255** | **20.0 / 49.0** | **0.229** |
| Tip control blue (008 stroke advection) | 10 @ 7 | 0.449 | 58 / 235 / 255 | 22.3 / 48.7 | 0.468 |
| Reference pink | 31 @ 4.3 | 0.073 | 93 / 144 / 253 | — | — |
| Baseline pink (Fibers 70/30) | 29 @ 3.48 | 0 | 148 / 176 / 205 | 11.7 / 26.7 | 0.268 |
| **Candidate pink (strand, 31 clumps)** | **20 @ 5.0** | **0.028** | **113 / 137 / 170** | **28.3 / 50.3** | **0.280** |
| Tip control pink (008 stroke advection) | 14 @ 5.71 | 0.543 | 128 / 250 / 255 | 18.3 / 64.0 | 0.531 |

**What the crops show.** The candidate is the first engine result in this
series that paints **separate wide ribbons with open paper valleys,
per-ribbon staggered ends and a strand-level height field**. The baseline's
20 fine lanes are a contiguous field with no paper between them; the true
008 stroke-advection control paints sparse wavy noodles (paper 0.449 blue /
0.543 pink) — the invalidation 008 measured. The remaining candidate gaps are the
**solid body** (blue paper 0.156 vs the reference's 0.027; the pink is
already 0.028 vs 0.073) and the **broad near-white crest** (the
multiplicative sheen tops at ~50/255; the reference's 252 is broad). The
pink's pitch (5.0 vs 4.3) and paper (0.028 vs 0.073) are close; the blue's
pitch matches (12.83 vs 12.4) but the stroke is shorter, so it shows fewer
ribbons.

**Correction (2026-12-03).** The first contact sheet showed the tip control in
the 008 workbench's default `tipmode=dab` — the SHIPPED dab-space tip —
because the 008 tip law is selected at module load from the page URL and the
009 runner had not forwarded `tipmode=stroke`. That image (22 ridges @
4.41 px, paper 0) was not the 008 stroke-advection field. The runner now
forwards the flag; the true control paints the sparse noodles above, and
`results/side-by-side.html` carries the warning and the corrected crops.

## 6b. 009b — density, structured hairs, taper (2026-12-03)

`results/side-by-side-009b.html`. The artist directed density + structured
hairs + taper before the illumination round.

**The reference re-measured (consistent method).** The engine probe scans the
inset core; `measure-reference.mjs` scans the full crop. At the SAME core
window (8 % x / 20 % y inset, ridge threshold 120, paper = luma ≥ paper−8):

| Reference | Ridges @ pitch (core) | Full-crop count | Paper core / mid-body | Ink / gap run |
|---|---|---:|---:|---:|
| Blue | 4 @ 24.0 px | 13 @ 12.4 | 0.023 / 0.010 | 205 / 3 px |
| Pink | 19 @ 4.26 px | 31 @ 4.3 | 0.058 / 0.008 | 204 / 1 px |

**Finding.** The reference's mid-body is 99 % inked: its ribbon separation is
**shading**, not open paper. The 009a candidate's valleys were open paper
(mid-body paper 0.084 blue, 7 source-px gaps) — a different structure from
the reference. 009b therefore keeps the body continuous and moves ribbon
identity into the HEIGHT (and, in 009d, the light).

**Law added (probe variant).**

- **Density spawn law** (probe JS): `count = round(sizePx / pitchPx)` when a
  pitch is requested — 12.4 px → 14 clumps (blue), 4.3 px → 39 (pink).
- **Valley floor** `uProbeStrandValley` (0 = 009a; 0.55 blue / 0.5 pink):
  `body = max(union, valley · presence · maxLoad)`. Coverage stays painted
  between clumps; the floor is gated by the clumps' own staggered starts and
  loads, so the tips stay real.
- **Rim** `uProbeStrandEdge` (0.92 → 0.95) and a narrower half-width jitter
  (0.95..1.05 vs 0.90..1.10).
- **Structured hairs** `uProbeStrandHair` / `uProbeStrandHairPitch`: a fine
  sine lane riding each clump centre with a slow along drift. It modulates
  the FILM (±35 %) and the HEIGHT (45 %) — never the cover (the 2026-11-28
  transparency rule).
- **End stagger** `uProbeStrandEnd` (0.6 → 1.0): per-clump takeoff offsets
  span ±0.5 of the frontier.

**Blue (dry 0 / load 100, sheet path, 2× crop; `results/props-*.json`):**

| Arm | Ridges @ pitch | Paper core/mid | Luma p5/50/95 | \|shade\| p95/max | Relief | Start/end |
|---|---:|---:|---|---:|---:|---|
| 009a snapshot (old law) | 6 @ 12.83 | 0.156 / 0.084* | 56 / 74 / 255 | 20.0 / 49.0 | 0.2286 | 0.083 / 0.284 |
| **009b geometry** | 0 @ — | 0.063 / **0.000** | 56 / 69 / 251 | 18.3 / 47.3 | 0.2286 | 0.077 / **0.435** |
| **009b full (+ hair)** | 0 @ — | 0.063 / **0.000** | 58 / 71 / 251 | 18.3 / 46.3 | 0.2286 | 0.076 / **0.435** |

\* measured directly on the 009a image; the 009a JSON predates the mid-body
metric. The blue "0 ridges" is honest: under the 009a multiplicative sheen
the solid body has no bright maximum above 120 — the crest lines arrive in
009d. The pitch is the spawn law (12.4 px) and is read from 009d's crests.

**Pink (2× crop):**

| Arm | Ridges @ pitch | Paper core/mid | Luma p5/50/95 | \|shade\| p95/max | Relief | Start/end |
|---|---:|---:|---|---:|---:|---|
| 009a snapshot | 20 @ 5.0 | 0.028 / — | 113 / 137 / 170 | 28.3 / 50.3 | 0.2800 | 0.097 / 0.910 |
| **009b geometry** | 21 @ 4.76 | 0.012 / 0.000 | 118 / 135 / 158 | 23.0 / 47.7 | 0.2722 | 0.098 / 0.920 |
| **009b full (+ hair)** | **23 @ 4.35** | 0.012 / 0.000 | 119 / 137 / 159 | 22.3 / 46.7 | 0.2673 | 0.097 / 0.919 |
| Reference pink | 19 @ 4.26 (core) | 0.058 / 0.008 | 93 / 144 / 253 | — | — | — |

**Readings.**

- **Density**: the pink pitch is now 4.35 px vs the reference's 4.26 (core
  method; 4.3 full-crop) — matched. Blue's spawn pitch is 12.4 px = 14
  clumps; 009d's crests read 5 @ 15.4 px in the core (≈7–8 ribbons across
  the visible band), so the blue's per-column count still under-reads the
  actual 14 clumps (merges + intermittent crests).
- **Solid body**: mid-body paper 0.084 → 0.000 blue, 0.000 pink (reference
  0.010 / 0.008).
- **Taper**: the blue end ratio 0.284 → 0.435 with start 0.076. Pink's end
  ratio stays 0.92: the wave scene's bbox-end window is on the wave's shallow
  tail, not an exposed frontier — the blue scene is the taper witness.
- **Hair**: changes the film and relief digests; the COVER digest is
  byte-identical to the hair-off arm. Under the multiplicative sheen its
  aggregate |shade| is unchanged (the lanes are below the wide tap); 009d
  makes them visible.
- **Layer path** (`parity` with Edge 0.001): taper preserved — sheet
  0.076/0.435 vs layer 0.056/0.423; mid-body paper 0/0; normalized white
  residual p95 **1.74** (009a 3.62), relief p95 1.958, scaleDark 0.9664,
  reliefScale 0.9245.
- **Identity**: neutral byte-identical on acrylic (`1379f37c / 5572b9d4 /
  f3726c85 / f015702d`) and watercolor (`acd8c77f / 00c17168 / 9fc6aa60 /
  7f317f48`); replay identical (`33610504 / f5da3c9e / b63de13d / de5c5fdc`);
  flag-off identical to baseline; a different mutation + seed re-patterns
  (`80989a5b / 8dc7f5b8 / afe27f90 / f6e0d49c`).

## 6c. 009d — additive strand sheen (2026-12-03)

`results/side-by-side-009d.html`. The 009a display folds the sheen into ONE
multiplicative `shade`, capped at `EMBOSS_SHADE_MAX` 1.5; on a dark blue it
tops out near 50/255 while the reference crest is 252. 009d adds a
probe-only **additive white glint** on the same strand-height normal:

```
glint = add · light · bump · smoothstep(specLo, specHi, height)
      · ( pow(max(dot(n, H),0), gloss) − pow(H.z, gloss) )
lit = min(lit + glint, 1)          // display modes 2 (sheet) and 3 (white)
```

It is added to the rendered TRANSMITTANCE after the pigment term — additive
light, not a scaled pigment. Two limits are explicit: the live pigment-alpha
mode 4 keeps its multiplicative shade (a shipped law needs its own glint
there), and the glint rides the emboss tap (1 texel used here) rather than a
dedicated analytic strand normal.

**Blue (tap 1, hair 0.22, 2× crop):**

| Arm | Luma p5/50/95 | \|shade\| p95/max | Ridges @ pitch | Paper core/mid |
|---|---:|---:|---:|---:|
| 009d control · shipped sheen (gain 2, add 0) | 58 / 71 / 251 | 16.7 / 42.7 | 0 | 0.063 / 0.000 |
| **009d A · additive only (add 4, gloss 8, gain 0)** | 59 / 75 / 252 | **113.3 / 190.3** | 5 @ 15.4 | 0.064 / 0.004 |
| **009d B · additive 4 + shipped sheen** | 59 / 75 / 252 | **116.7 / 190.3** | 5 @ 15.4 | 0.064 / 0.004 |

**Pink (tap 1, hair 0.22, 2× crop):**

| Arm | Luma p5/50/95 | \|shade\| p95/max | Ridges @ pitch | Paper core/mid |
|---|---:|---:|---:|---:|
| 009d control · shipped sheen | 120 / 137 / 158 | 20.3 / 42.3 | 23 @ 4.35 | 0.012 / 0.000 |
| 009d A · additive 4 only | 121 / 141 / 190 | 52.3 / 97.0 | 22 @ 4.55 | 0.012 / 0.000 |
| **009d B · additive 8 + shipped sheen** | 121 / **144** / **223** | **86.7 / 130.3** | 22 @ 4.55 | 0.013 / 0.001 |
| Reference pink | 93 / 144 / 253 | — | 19 @ 4.26 (core) | 0.058 / 0.008 |

**Readings.**

- **The glint works**: blue |shade| p95 jumps 16.7 → 113 (max 190), the luma
  P95 reaches 252 — the reference's 252. Pink needs **additive 8**: the
  lighter pigment's transmittance is already high, so the same gain lifts it
  less (P95 194 at add 4 → 223 at add 8). A shipped law should normalize the
  glint by pigment luminance (or expose it as a per-medium gloss).
- **The glint's shape is the remaining gap**: the reference's crest lines are
  continuous along each ribbon; the probe's are intermittent (they light the
  height valley's flanks where the normal meets the half-vector). A
  dedicated analytic strand normal, or a broader/rounded height profile, is
  the next lever — not a higher gain (add 8 on blue over-brightened the body
  and inflated the paper count).
- **Identity is untouched**: the glint is display-only; the deposit, cover
  and relief digests are identical across the 009d arms (cover
  `a40bbcd1`/`f4663d55`, relief `3bd95f5d`/`c4dcd165`).

**Metric caveat.** Ridge counts depend on the measurement window and the
threshold: at the engine's core window the reference blue is 4 @ 24 px and
pink 19 @ 4.26 px; the full-crop figures (13 @ 12.4 / 31 @ 4.3) are not
directly comparable to the candidate's core numbers. Pitch claims in this
document state their window; the visual sheets are the gate.

## 6d. 009r — native-bristle one test: the carrier finding (2026-12-03)

One test, as specified: native lattice at the reference pitch, narrow
profiles, wide body removed, Pickup 0 / warp 0, strand field off.

```
node probe/run.mjs --gate props --flavor candidate --scene pink \
  --dry 0 --load 100 --strand 0 --zoom 2 --pickup 0 --warp 0 \
  --bristleSpacingPx 4.6 --bristleNarrow 1 --hairs 1 --tag fibre1
```

Probe-only edits backing the test (neutral default off, neutral gate held):

- `bristles.ts`: `setProbeBristleRadiusRange(0.20, 0.25)` remaps the SAME
  `radiusScale` rng draw into the reference's range (one draw per bristle,
  the stream order unchanged); `setProbeBristleHairs` + `bristleHairsValue`
  override §4.5's `uHairs` binding (shipped 0.45).
- `Engine.ts`: `uHairs` binding reads `bristleHairsValue()`.
- `probe.ts`/`run.mjs`: `--bristleNarrow`, `--hairs` flags + config echo.

Measured (`results/props-candidate-pink-d0-l100-off-z2-bs4.6-bn1-hr1-fibre1-*`):

- ridges 24 @ 4.08 px (the wide-profile `nat43` run read 22 @ 4.59);
  `paperFraction` 0.012, `paperMidBody` 0 — the only paper is at the ends.
- luma at reference scale: mean 0.628, p5 0.380, p50 0.583.
  Reference `reference-pink.png`: 0.489 / 0.177 / 0.344. The shipped
  baseline at the same scene: 0.594 / 0.414 / 0.552. The narrow test is
  pale: it has texture, not the reference's dark separated fibres.
- The COVERAGE target is near-solid through the body; fine fibre stripes
  appear ONLY at the two ends, where few dabs overlap each texel.
- Neutral identity gate held byte-identical: acrylic `1379f37c` /
  `5572b9d4` / cover `f3726c85` / relief `f015702d`; watercolor
  `acd8c77f` / `00c17168` / `9fc6aa60` / `7f317f48`.

**The test welds.** The narrow profiles do print thin fibres where a texel
is covered by one or two dabs (the ends), but the body is the UNION of ~100
overlapping dabs, and every dab evaluates the native lattice in its own
dab-rotated frame (`across = q.x`). Each dab's 40 fibres land at a slightly
different document across; on the pink scene's S-curve the union paints
every gap. `uHairs`, `radiusScale`, spacing and Pickup are all the wrong
levers: the gather is per-dab by construction, so no gather-side parameter
can make the lattice stroke-invariant.

**The carrier finding (the missing piece).** The per-dab gather cannot
produce separated fibres on a curved stroke without a stroke-space carrier.
The next architecture is a ONE-SHOT STROKE-SPACE DEPOSIT — the fibre
lattice evaluated in the stroke's anchored frame and rasterized once over
the stroke's arc — not more gather tuning. The identity/load/touch/pigment
state must live on that stroke-space carrier; the existing per-bristle
reservoir rows remain the source for it.

## 6e. 009s — colour-noise isolation and the pixel-arc taper (2026-12-03)

Directive: the colour noise is a blocking gate; isolate it on the SAME fibres
before any look work, report the per-arm metrics and the chosen root cause.
The fibres are the fibre1 arm: 40 native bristles (pitch 4.6 px), radiusScale
0.20–0.25, hairs 1, strand off, dry 0, load 100, pickup 0, warp 0, at 1:1
(`--zoom 1`). Every earlier "2×" crop was a nearest-neighbour ENLARGEMENT,
never a resample; all measurements below are document-scale 1:1.

### Film / accumulation — measured, not assumed

Base (fibre1 at 1:1), core (`noise` + `inkLine.coreFilm`): cover mean
**0.892**, transparent film alpha **1.000**, carried **K0 5.196** (S 0.0133),
display luma p5/p50 **96.6 / 137.7**. The core is solid in coverage AND
opaque in film; it is not thin. The pale value is carried-pigment strength.
The reference (same core definitions on reference-pink.png): luma p5/p50
**42.6 / 77.9**, chroma mean/std **157.2 / 66.1**, hpStd **17.73**.

### The four prescribed arms (same fibres)

| arm | change | luma p5/p50 | hpStd | chroma mean/std | K0 | verdict |
|-----|--------|-------------|-------|-----------------|----|---------|
| base | — | 96.6 / 137.7 | 13.80 | 136.1 / 36.0 | 5.196 | pale plate |
| A | value jitter flat (vj = 1) | 96.6 / 137.8 | 13.78 | 136.1 / 36.0 | 5.211 | **null** — the ±4 % carrier jitter averages out in the 5-bristle gather |
| B | flat grain inside a fibre | 96.3 / 136.2 | **11.56** | 139.7 / 31.3 | 5.319 | real but partial: −16 % hpStd, −13 % chromaStd, fibres fatten (start width 72→88) |
| C | emboss 0 | 97.1 / 137.8 | 13.70 | 137.1 / 34.6 | 5.196 | **null** — the display relief is not the noise |
| D | pickup 50 (also 100) | 96.6 / 137.7 | 13.80 | 136.1 / 36.0 | 5.196 | **null by law / byte-identical**: the carrier's same-paint cosine gate zeroes `liftGate` on a single-colour scene, so there is nothing foreign to pick up |

A, C and D refute their hypotheses; B is a real but narrow contributor.

### Chosen root cause — the FIBERS trellis was ON (arm E)

The probe defaults bind `fiberLine 70 / fiberCell 30` on every native-fibre
run. `fiberLane` scales the gathered K **and** S per bristle and per 6-px
along cell — a thinner film of the same paint — keyed on
`uAlongPx + q.y*hw`, the PLUS form that re-times every dab. Its mean lane
factor is ≈0.55, so it halves the film. One run with `--line 0 --cell 0`:

| run | luma p5/p50 | hpStd | chroma mean/std | K0 | S | cover | cover digest |
|-----|-------------|-------|-----------------|----|---|-------|--------------|
| base | 96.6 / 137.7 | 13.80 | 136.1 / 36.0 | 5.196 | 0.0133 | 0.892 | 4ebd6af5 |
| E lanes off | **70.5 / 84.1** | 15.09 | 185.7 / 30.8 | **9.372** | 0.0240 | 0.892 | 4ebd6af5 |

The cover and relief digests are unchanged: only the FILM changed. K nearly
doubles, S doubles with it (K/S constant — the hue is untouched, 325.9), and
the core midtone lands on the reference's (84 vs 78). The pale plate and its
value brick are the Fibers trellis, not the deposit, grain, emboss or pickup
— which is exactly why the core measured "solid in coverage but pale in
film".

### Pixel-arc per-fibre taper (implemented, probe-gated)

`uProbeArcTaper` (probe gather only; the shipped/neutral text is untouched):
- start arc: the shipped per-bristle landing stagger, evaluated at the
  PIXEL's arc `uAlongPx - q.y*uHalfWidthPx` (008's minus form), so every
  overlapping dab prints the same start state;
- end arc: a WEDGE on the dab's leading frontier,
  `0.62 - 0.42*state.y² ± 0.05` (centre fibres reach furthest; rim fibres end
  earlier) plus a seeded per-fibre jitter — the reference's frayed exit;
- both fade the profile radius (width) and the deposit alpha
  (`g.coverage *= taperMask`) over 1.5 × the fibre pitch (≈6.3 px).
The gather's no-profile fallback is now STRAND-ONLY (`else return g`); with
the strand off it must return paper exactly as the shipped gather does.

Measured width(arc), E + taper:
- start: 9 → 58 px over the first 12 columns, continuity 1.0, step 5.07
  px/column — a continuous ramp, not dot-dash;
- first exit attempt with a seed-only stagger: end ratio 0.86 (still a round
  dab frontier). The across-wedge law gives end width 87 → 38 px (ratio
  0.53), continuity 1.0, step 4.93 px/column. No synthetic cap, no
  threshold specks.

Combined gate configuration (lanes off + flat grain + taper): luma p5/p50
71.9 / 84.1, hpStd 15.16, chroma 185.2 / 31.3, hue 325.9, K0 9.321, cover
0.887; start/end ratios 0.334 / 0.563, continuity 1/1, steps 5.2 / 4.87.

Known harness limit: arms B/T and the combined run use the PROBE gather,
whose `bristleReliefProbeFS` is strand-only, so their relief is 0. Arm C
(emboss 0) measures the display relief at ≤0.1 luma and ≤0.1 hpStd on the
core, so the isolation conclusions are unaffected; the final law must restore
the shipped relief program.

### Gate result

- Colour-noise gate: **PASS on the root cause.** With the Fibers lanes off
  the core value matches the reference (84 vs 78), the hue matches
  (325.9 vs 321.7), and none of the prescribed arms removes a further
  systematic value modulation. What remains is the reference's WIDER,
  better-separated trails (chromaStd 66 vs 31; darker cores, p5 43 vs 72) —
  the gated density/merge and pigment-strength work.
- Taper gate: **PASS on the coordinate law and continuity.** width(arc) is
  continuous at both ends; the exit is per-fibre and frayed.
- Neutral identity: re-run after every edit. Acrylic
  `1379f37c / 5572b9d4 / cover f3726c85 / relief f015702d`; watercolor
  `acd8c77f / 00c17168 / 9fc6aa60 / 7f317f48` — byte-identical.

Artifacts: `/tmp/agent-runs/009s-compare-1x.png` (reference, base, E, E+T at
1:1); `/tmp/agent-runs/009s-tips-2x.png` (tips at 2× nearest); per-arm JSON +
pngs under `/tmp/agent-runs/009s-*`. Workbench-only; no shipped change.

## 7. Controls and lineage (gate 3)

The **shipped lane law** (Fibers 70/30, warp 0) is the baseline in every
render; the **008 tip field** is the labelled tip control (textured stroke,
`tipmode=stroke`, L = 150, warp 0.2, same scene). (b) is **not a re-run of 008**:

- **Identity** comes from the brush's own carrier lattice partition into
  clumps, not from the tip texture's pixels.
- **Density** comes from the clump spawn count and fill, not from the tip's
  white duty (008's 9.6 % duty painted 0.255 of a row).
- **Scale invariance** comes from the pitch being brush-relative
  (`2 / count` in across units), not from magnifying a fixed 512² tip
  (008 collapsed at 1024 px).
- **Merge** is the analytic union of clump profiles with per-clump wander;
  008 had one dot = one lane, no merge.
- **Sheen** is the clump cross-section height, not the emboss on a
  thresholded coverage field.
- The one shared law is 008's transferable result: the **arc-length
  coordinate** (`uAlongPx − q.y·hw`); here it paces the strand profile, not
  a tip sample.

## 8. Carrier mapping (gate 4)

The strand identities **are** the existing carriers: clump `c` maps to the
bristle rows `[c·count/N, (c+1)·count/N)`; its centre row supplies `state.x`
(load), `paintA/B` (carried pigment and pickup) and the value jitter. No new
state, no new target, no new RNG. Re-bake/replay is exact because the
carrier is rebuilt from the recorded bristle set and the dabs; the seed is
the only new recorded value. The one approximation: a pixel's along load is
the **last covering dab's** carrier load, not an exact per-arc history (a
half-width lag on a monotone depletion). The per-arc exact history would be
(c)'s table; the visual difference is small and the pickup colour still
follows the wet-on-wet order.

## 9. Artifact risks

| Risk | Evidence | Severity |
|---|---|---|
| **Valley mode is a product decision** | 009a's open valleys show the under through the strand silhouette; 009b's valley floor (0.55/0.5) keeps the body solid (mid-body paper 0.000), matching the reference's 0.010. A shipped law should expose the valley as a brush mode; UAT over an under for the open setting. | product decision |
| **Hash seed truncation** | `hash21` integer cells: 0..1 seeds are identical. Scale into the cell; record the scaled value. | law correctness |
| **Too much merging** | Ribbon count 3–18 from 13 clumps; below-median 29–35 %. Count/fill/wander must be recorded params; the density spawn law now fixes the pitch (pink 4.35 vs 4.26). | tuning |
| **Hair visibility depends on light** | 009b's hair lane changes film/height with the cover byte-identical; under the multiplicative sheen it is subtle (aggregate |shade| unchanged). 009d's glint reveals it; the mode-4 live path still needs a matching term. | look, 009d |
| **Sheen ceiling** | Closed for the sheet/white display: additive glint lifts blue |shade| p95 16.7 → 113 (P95 luma 252) and pink 20.3 → 86.7 (P95 223 at add 8). Remaining: the crest lines are intermittent vs the reference's continuous crests, and display mode 4 (live pigment alpha) still uses the multiplicative shade. | look, 009d |
| **End taper is frontier-only** | The per-clump end stagger writes the exposed takeoff band; the sheet cannot un-paint earlier dabs. 009b end ratio 0.284 → 0.435 blue (pink's wave tail reads 0.92). A layer path or a pre-stroke mask would make it stronger. | look |
| **Layer-edge residual** | 009b normalized p95 1.74 (white) / 1.958 (relief) — better than 009a's 3.62; taper preserved on the layer (0.076/0.435 → 0.056/0.423). The live display and merge share the law by construction; UAT. | parity |
| **Cost under SwiftShader** | +34–42 % stroke time at 009a; the renderer in this session reported ANGLE/Metal on the M3 Max, so re-measure on the packaged build (009e). The 009b/009d additions are fragment math and display uniforms — no new draws or targets. | performance |

## 10. 009b–e status

- **009b — DONE (2026-12-03)**: the density spawn law
  (`count = sizePx/pitchPx`), the valley floor, the stronger per-clump end
  stagger, and the within-clump hair lane (film + height, never the cover).
  The taper is verified on the stroke-layer path (sheet 0.076/0.435 → layer
  0.056/0.423). Measured at the blue/pink render size; the 64/256/1024
  ladder moved to 009c.
- **009c — REMAINING**: state the canonical size mapping (24 px true small,
  32–80 flat scale 1); ridge count/width/pitch and paper/relief at
  64/256/1024; no field-like magnification. The pitch law is stated and
  brush-relative; the ladder is unmeasured.
- **009d — DONE (2026-12-03)**: the probe-only additive glint on the strand
  height, additive 4 @ gloss 8 blue and additive 8 pink (per-pigment
  exposure). The sheet/white display reaches the reference's crest luma;
  a dedicated analytic strand normal (for continuous crest lines) and the
  mode-4 live term remain for a shipped law.
- **009e — REMAINING**: fibers-0 / emboss-0 / untextured / watercolor
  byte-identical; live vs committed; re-bake/reload; per-dab draws/targets/
  texels at 256²/1024² on the packaged build. (The neutral identity,
  replay identity and layer parity are already green in this workbench.)
- **Proposed live UAT rows** (after 009c/009e, not now):
  1. Acrylic strand brush, 256 px, paint a sweep: separate ribbons with
     per-ribbon ends and continuous paint between them; no dab cadence.
  2. Same at 64 / 1024 px: the ribbon count/pitch follows the brush, no
     magnification collapse.
  3. Over a contrasting under: the default valley floor hides the under; the
     opt-in open-valley mode shows it.
  4. Load 100 / dry 0 vs load 50 / dry 50: ribbons thin/drop out per strand,
     not uniformly.
  5. Live vs committed (Edge transparency): the same ribbon structure and
     sheen, including the crest lines.
  6. Fibers 0 / Emboss 0 / watercolor / untextured: identical to the current
     build.
  7. Sheen: the crest highlight reaches the reference's near-white; the pink
     needs the additive exposure and the blue does not.

## 11. Exact patch

`patches/shaders.diff` and `patches/Engine.diff` against `328d97878`:
- `bristleGatherSource(extended, probe)`: the probe variant only — the clump
  field (`strandHash`/`strandPitch`/`strandCentre`/`strandProfile`), the
  valley floor (`strandBody`), the hair lane (`strandHair`), the rim/edge
  and end-stagger uniforms, and `strandH`.
- `bristleReliefProbeFS`: the relief on `strandH`.
- `displayProbeFS`: the wider tap, the multiplicative sheen controls and the
  009d additive glint (`uProbeSpecAdd` / `uProbeSpecGloss`).
- `Engine`: `ProbeStrand` (count/fill/wander/start/ramp/seed/solid/hair/
  hairPitch/edge/valley/end/reliefTap/specLo/specHi/specGain/specAdd/
  specGloss), `setProbeStrand`, the lazy probe programs, the probe display
  selection, the probe uniform binds.
- The shipped neutral/extended/display programs are the pre-change source
  verbatim (the neutral gate is byte-identical on both mediums).

## Files

```
009-bristle-strand-engine/
  README.md                 frontmatter, research, harness, trail, limits
  VERDICT.md                this document (009a approved; 009b+009d done)
  patches/shaders.diff      workbench vs base — the strand + glint law
  patches/Engine.diff       workbench vs base — probe programs and binds
  probe/probe.ts            gates, metrics, effective-config echo, signatures
  probe/run.mjs             flags → URL; results naming
  probe/round-009bd.sh      the exact 009b/009d render matrix
  probe/make-sheet.mjs      manifest sheet builder with the abort gate
  probe/sheets/*.json       the three sheet manifests (009a/b/d)
  probe/index.html          the headless page
  reference/                the 007 image + the blue/pink crops
  results/                  gate JSONs, three side-by-side HTMLs, PNG crops
  workbench/                disposable copy (gitignored)
```

## 12. 009x — isolated fixture gates (2026-12-03)

The artist's judging change: **no criterion is judged on a full stroke any
more.** Each criterion gets its own minimal scene at 256², run through the real
engine, with a BINARY gate. A failed gate stops the integration chain; no
full-stroke look render is allowed until the fixtures pass.

Gate: `--gate fixture --fixture <name>` (one headless process per fixture).
Scenes are countable through three probe-only spawn controls that keep every
shipped RNG draw (neutral gate byte-identical):
`setProbeBristleCount(n)` (1…256, replaces the 40-row floor),
`setProbeBristleCentered(true)` (across = 0, jitter draw kept), and the
existing radius-range override. Per-entry stroke params drive the Load knob;
`RunOpts.paperStrength` gives a flat-sheet control. Fixture 6 writes the REAL
relief target from CPU half-floats (`uploadHalf`, RED) and lights it with the
REAL display/emboss; no CPU shader twin.

### Verdicts (G0)

| # | Fixture | Verdict | Decisive measurements |
|---|---------|---------|-----------------------|
| 1 | fusion | **PASS** | two single hairs @30°: crossing peak 0.3567 vs arm peaks 0.2805 (load 1.0) + 0.0575 (load 0.6); sum 0.338; no notch (max 2-px drop 0.028 vs median 0.28); wedge between the arms 0.000 |
| 2 | heights | **PASS** | five hairs, Load 20/40/60/80/100 → row-window peaks 0.0027, 0.0334, 0.0480, 0.1770, 0.2798; monotonic ascending (ratios 12.5, 1.44, 3.69, 1.58); spread 105×; no saturated pair |
| 3 | tips | **FAIL** | taper lengths monotonic in the recorded speed (entry 8/6/4 px, exit 29/27/15 px slow→fast) and continuity 1.000, but the EXIT tip opacity is flat: 0.08/0.11/0.10 (entry 0.12/0.15/0.22; range 0.03 < 0.05) |
| 4 | paper | **PASS** | bare paper hpStd 1.04; paper-isolated contribution in the thin patch (textured²−flat²) 2.11 = 2.03× bare; cover fill 0.997; paint luma std 11.14; pure-white fraction 0.000 |
| 5 | placement | **FAIL** | 20-hair chunk field renders ~comb spacing: 10 chunks of 2 → gaps 5,7,5,7,8,5,7,5,7,8 px, NN-gap CV 0.178, no cluster/gap (max 8 < 1.5×median 10.5); 6 chunks of 3–4 → gaps 8,13,11,9,10, CV 0.169, max 13 < 15. Row width/load lag-1 correlation passes (0.90 / 0.53 on the 6-chunk field; 0.40 / 0.48 on the 10-chunk one) and replay is byte-identical |
| 6 | light | **FAIL** | all physical gates pass — plateau rims +0.762, groove inverts −0.762, sphere +0.125, every sign flips az 130°→310°, and the measured shading RECOVERS the light: az 130.1°, el 39.2°, \|L\| 0.967 — but the shipped display's peak shade is **1.514 > EMBOSS_SHADE_MAX 1.5** on the canonical 3-px step (clipped highlight); the spec-0 probe display peaks at 1.475 |

Stopped at G0: no integration pairs were run (1+2, 3+4, 5, 6) and no
full-stroke look render was made.

### Why each failure matters (measured, not guessed)

- **tips**: the taper law has no speed term. The entry/exit length trend that
  did pass rides the shipped speed→radius link, not the taper. At count = 1
  the arc-taper ramp is `1.5 · spacingPx` with `spacingPx` = the stroke width
  (20 px), so a lone hair is eaten by a ~30-px ramp (bodies 0.006–0.008).
  A per-fibre taper must scale with the fibre/lattice pitch (a synthetic
  pitch in the lone-hair fixture), never with the stroke width
  (Round-2 ruling, 2026-12-03).
- **placement**: `chunkBristles` places chunk centres on a uniform cell with
  ±25 % jitter; that is a comb with noise, not clusters and gaps. The
  20-hair set also cannot support 10–15 masses of 2–5 hairs (10 chunks forces
  every size to 2). The correlated row width/load is already real.
- **light**: the emboss gradient is correct (the pick proves it), but the
  Blinn sheen lifts the crest into the shade clamp. This is the artist's
  "no glare/specular" complaint measured: the shipped display clips at the
  ceiling on a 3-px ramp; the reference's crest contrast must be reached
  without a clipped highlight.

### Protocol notes (so a re-run is reproducible)

- 256², cold paper, seed 0xc0ffee, one engine per fixture process; iteration
  artifacts in `/tmp/agent-runs/009x-fixtures/<fixture>/` (scratch, not
  `results/`).
- fusion: mid-arm sampling at |t| 16–28 px excludes both the crossing's
  additive tail (~10 px) and the shipped end cap (~13 px); continuity is a
  step test (no 2-px drop > 0.25·median), because the load-depletion gradient
  is a separate criterion.
- heights: peak per known hair row (±3 px) on a MEDIAN-over-along profile;
  the lowest Load is a 1 %-of-top whisper and defeats a local-max detector.
- tips: speed = recorded input density over the same 128-px path (41/17/5
  samples at the adapter's fixed tick); no speed value is invented.
- paper: the same stroke on paperStrength 0 isolates the paper's contribution
  in quadrature; the white digests differ, proving the control ran.
- placement: median-over-along profile; rendered ridges plus the real texture
  readback (state/shape) for the row correlations.
- light: synthetic plateau/groove/sphere half-floats uploaded into the real
  relief target inside the paint band's core; shading measured as
  (shaded − unshaded)/(unshaded − min channel) at intensity 0 vs 1, the
  exact display law; light inferred by least squares of
  `delta = 2.3·(n·L − Lz)`.

### Harness additions (workbench only)

- `bristles.ts`: `setProbeBristleCount`, `setProbeBristleCentered`
  (probe-only; one RNG draw per field preserved).
- `Engine.ts`: `readBristleShape()` (probe-only read of the shape texture).
- `probe.ts`: `fixture` gate + six scenes/gates, per-entry stroke `params`,
  `RunOpts.paperStrength`, synthetic relief upload + light sweep; fixed the
  bristle-readback offset (state starts at 2/3 of the concatenated buffer, not
  at `count·8` — earlier probe-reported loads were wrong, renders unaffected).
- `run.mjs`: `--fixture`, `--bristleCount`, `--bristleCentered`,
  `--bristleRMin/--bristleRMax`; fixture verdict summary; exit code 2 on FAIL.

### Identity

Neutral gate at 512 with all probe flags off is byte-identical:
acrylic `1379f37c / 5572b9d4 / f3726c85 / f015702d`,
watercolor `acd8c77f / 00c17168 / 9fc6aa60 / 7f317f48`, baseline == candidate
for both. Pairwise identity also holds at 256.

---

## 13. Round 2 — the speed-taper candidate was REJECTED on the visual gate; G0 restored (2026-12-03)

### Heights accepted

The linear accumulation law is accepted. With `heightSmooth:1` (the physical
height is not gated by the binary deposit threshold) and `linearRelief:1`
(the per-dab relief volume is linear in Load while the pigment keeps its exp
concentration), the five-load ladder measures
`0.0565 / 0.1116 / 0.1635 / 0.2233 / 0.2825` for Load 0.2–1.0:
normalized `0.2824 / 0.2791 / 0.2724 / 0.2791 / 0.2825`, through-origin fit
R² 0.9991, slope 0.2796, max relative error 2.6 %. The dab ladder (the same
hair crossing a 32-px pass N times, with the turns outside the 10-px dab
footprint) measures `0.281 / 0.594 / 0.905 / 1.140` for N = 1..4:
normalized 0.281 / 0.297 / 0.302 / 0.285, R² 0.9955, h4/h1 4.06, no clamp.
Paper reads exactly 0. This law is NOT to be re-opened.

### Tips: numeric PASS, visual REJECT

A candidate with a per-fibre speed taper (ramp on a synthetic 4-px lattice
pitch, length ×1..4 with the recorded segment speed, opacity and width
ramps steepened with speed) passed every numeric gate:

- recorded speeds 0.43/1.23/3.43 (entry) and 0.66/1.89/5.25 (exit) doc
  heights/s;
- entry/exit taper lengths 2/3/5 px and 4/5/8 px (increasing);
- entry/exit tip opacity 0.54/0.49/0.23 and 0.35/0.31/0.11 (decreasing);
- tip width 1.88/1.87/1.53 and 1.88/1.88/1.53 px (decreasing);
- body 0.2169 for all three, continuity 1.000.

The artist rejected it against the 20:21 G0 image: the extreme arms are
wrong (fast nearly invisible, slow a dense blob), and the body height
(0.217) is far from the G0's subtle 0.006–0.008. Monotonicity is not
naturalness. The G0 is the accepted visual reference.

### G0 restored

The G0 tips fixture and flags are restored (`--height 1 --arctaper 1`, the
shipped pixel-arc taper, the G0 scene and measurement). The re-run reproduces
the 20:21 G0 byte-for-byte on the visible outputs:
transparent `891dac0e`, white `adea85f0`, cover `e1a64d66`; the white and
normalized height PNGs are `sha256`-identical to the G0 files. The raw
half-float relief digest differs (`cd5bf28d` → `33334b65`) only in sub-visual
float LSBs from the enlarged probe shader; the 8-bit height map and the
render are identical. The G0's numeric opacity gate remains FAIL under the
old monotonic rule (entry 0.12/0.15/0.22, exit 0.08/0.11/0.10); the visual
G0 is the reference, not that gate.

### Acceptance rules from this point (artist, 2026-12-03)

1. The artist's VISUAL pick against the accepted G0 image is the acceptance
   gate; a numeric gate is necessary but not sufficient.
2. A speed criterion must include a natural BAND (the effect stays within a
   natural range), not only monotonicity. Extreme arms — a nearly invisible
   fast tip, a dense slow blob — are rejected.
3. Never replace an accepted G0 law/scene without the artist's explicit
   approval.
4. Fusion is PAUSED until Tips is visually accepted; do not move on. A fusion
   fixture that looks horrible fails regardless of its numeric gates.

The rejected speed-taper probe law remains in the workbench as a recorded
candidate (flags off on every G0/shipped path); it is not the accepted law.
The G0 tips fixture must not be replaced again without the artist's pick.

## 14. Tips closed on visual G0; fusion unfrozen with a new fixture (2026-12-03)

### Tips is CLOSED on the visual G0

- G0 (at-ht1-tips, 20:21) is the accepted tips visual. It must not be
  reopened or replaced without the artist's explicit approval.
- The speed-response criterion is WAIVED by artist decision — NOT passed.
  G0's numeric opacity gate (entry 0.12/0.15/0.22, exit 0.08/0.11/0.10)
  stays a DIAGNOSTIC only. The extreme speed-taper candidate is not resumed.

### Porting check: relief LSB debt

The G0 restoration reproduces every visible output byte-for-byte (white
`adea85f0`, cover `e1a64d66`, transparent `891dac0e`; the white and
normalized-height PNGs are `sha256`-identical), but the raw half-float relief
digest differs: `cd5bf28d` → `33334b65` — sub-visual float LSBs from the
enlarged probe shader. Accepted FOR THE FIXTURE ONLY. When the final strand
law is extracted from the workbench, the ported law must pass a replay
byte-identity check on the RAW relief digest (same record → same relief
bytes), not only on the 8-bit height map and the white render. Do not ship a
law that matches only visually.

### Heights stays accepted

The linear accumulation law is not reopened (see §13).

### Fusion unfrozen — fixture redesigned

fusion2-4 are rejected: the 90° full-chunk cross is a stress test, not the
fusion look. The new fixture (probe.ts, fixture `fusion`, 009x3) is:

- Main patch: FOUR nearly parallel single hairs in ONE short patch, loads
  0.30 / 0.55 / 0.80 / 1.00, inter-hair gaps 1.5w / 1.0w / 0.5w with
  w = 6.5 px (the nominal lone-hair width at Size 20). Expected: separate
  (paper valley) at 1.5w / low load, touching ridges at 1.0w, a fused mass
  with a continuous ridge at 0.5w; no blob, no notches, no alien silhouette.
- Secondary: TWO hairs crossing at 30° only. Heights add, both hairs stay
  continuous through the crossing, the acute wedges stay paper. No 90° cross.
- Visual gate: the 1:1 side-by-side (`fusion-sbs`) against the expected
  progression; the artist's pick is the acceptance. Numeric gates are
  necessary, not sufficient; the natural-band rule applies.
- One patch, no full stroke; one change at a time. Placement and Light stay
  paused until fusion passes visually.

### Fusion r3 — gates measured (2026-12-03)

Fixture: `fusion`, 256², Size 20, ONE hair per stroke, `heightSmooth:1`
`linearRelief:1`, Dry 0, Pickup 0. The spacing unit is MEASURED, not nominal:
one lone hair at Load 0.80, width at 10 % of its peak (the footprint toe) =
5 px. The 50 % core is only 3 px and shrank the ladder into one merged mass;
a nominal 6.5 px left the 1.0w pair paper-separated. Gaps: 7.5 / 5 / 2.5 px.

Loads 0.30 / 0.55 / 0.80 / 1.00; centre heights
0.0865 / 0.1416 / 0.3481 / 0.3481; saddle/stronger 0 / 0.242 / 0.853.

All gates PASS:

| gate | measured |
|---|---|
| parallelSeparate | saddle 0 ≤ 0.20 of the stronger centre; both centres > 0.002 |
| parallelTouch | saddle 0.0844 / stronger 0.3481 = 0.242 ∈ [0.15, 0.85] |
| parallelFuse | saddle 0.2969 / stronger 0.3481 = 0.853 ≥ 0.50; paint bridges |
| parallelContinuous | max drops 0.0051 / 0.0089 / 0.0209 / 0.0209 vs medians 0.0934 / 0.146 / 0.3667 / 0.3667; 0 notches |
| parallelSilhouette | 3 crests at y 84 / 91 / 98, all inside the group band 80–103; 0 alien crests |
| parallelNoBlob | fused width at 25 % of peak 7 px ≤ 12 px bound (1.6× the 0.5w+W envelope) |
| cross30Adds | crossing peak 0.3779 = 1.642× the stronger single hair (0.2301); the raw field sum is a DIAGNOSTIC (6.98 %) — separate strokes meet through the stroke-layer merge, not a raw sum |
| cross30Continuous | A: median 0.2144, max drop 0.0146; B: 0.1514 / 0.0123 |
| cross30Wedges | 0.0118 / 0.0016 = 7.3 % / 1.0 % of the weaker ridge (paper) |

### Images (1:1, review surface)

`results/fusion-r3-sbs.png` (white | height, both patches),
`results/fusion-r3-white.png`, `results/fusion-r3-height.png`,
`results/fusion-r3-cross-white.png`, `results/fusion-r3-cross-height.png`.
Raw run: `/tmp/agent-runs/009x-r3f/fusion/`.

Honest visual read: the 1.5w pair is a separate hair with a clean paper gap;
the 1.0w pair is a connected shoulder (saddle 24 % of the stronger centre),
not a paper gap; the 0.5w pair is one continuous ridge with no notch. The 30°
cross is a clean X — no notch, paper wedges, a raised crossing. The touching
stage is more legible in the height field than in the white render at 1:1.

Measurement lesson: a weaker-ridge valley ratio saturates at 1 whenever the
weaker hair sits on the stronger one's flank (the profile between the crests
never dips below the weaker crest). The touching metric is the saddle between
the two strand centres over the STRONGER centre.

Status: fusion NUMERIC gates PASS; visual acceptance PENDING the artist's
pick. No integration, no full-stroke render, no commit/push.


## 15. Placement — correlated multi-scale law corrected; numeric PASS at 512²/1024²; artist visual REJECTED as a look (2026-12-03)

The workbench `chunkBristles` now implements the correlated multi-scale
placement: 3–10 clusters of 2–5-row masses, small intra-bunch pitches
(0.015–0.09 across before the width fit), large inter-cluster valleys
(0.16–0.46), ALL gaps scaled so the masses span −0.93…0.93 with small edge
margins, the mass half-width capped at 0.6× the local mass pitch, and the
mass level drawn over the full 0.35–1 range independent of chunk size. The
cap sits above the sparse placement fixture's pitch (k ≤ 10), so its fields
are unchanged by the width cap; the level law affects the dense fields.

Two bugs were measured and fixed in this pass: the first correlated cut
accumulated the clusters from the left edge (half the brush empty, all
centres negative), and pinning one cluster to each rim then produced a
90-px central void on a 120-px brush (two bands). The final distributor
scales every gap so the masses reach both rims without a comb.

Fixture: straight 20-hair patch at 512²/1024², cc6/cc10, all numeric gates
PASS (replay byte-identical in every run):

| run | ridges | NN-gap CV | autocorr peak | max/min gap | row width/load lag-1 |
|---|---:|---:|---:|---:|---:|
| 512 cc6 | 6 | 0.809 | 0.310 | 9.2 | 0.713 / 0.547 |
| 512 cc10 | 8 | 0.617 | 0.206 | 5.17 | 0.465 / 0.582 |
| 1024 cc6 | 6 | 0.779 | 0.155 | 6.36 | 0.713 / 0.547 |
| 1024 cc10 | 12 | 0.946 | 0.228 | 15.5 | 0.465 / 0.582 |

Gate correction: the old min-gap ≤ 0.7×median proxy was replaced by
max/min ≥ 2.5 plus a valley ≥ 1.5×median; a fixed ratio is not scale-free
(the SAME normalised layout has 14–18 px intra gaps at 1024, 2× the 512²
8.5–9 px).

Images: `results/placement-{512,1024}-cc{6,10}-review.png` (1:1 crops and
2× nearest details, reference blue at 1:1). Raw:
`/tmp/agent-runs/009x-r4/final3/`.

**Artist visual (2026-12-03): the straight 10-mass patch is "très mécanique
et ressemble à rien à la référence" (the pink reference).** The straight
field is a mechanism test, not the look; its 8–12 visible lines are far
below the reference pink's 31 ribbons. The artist directs the final look to
the PINK brush with more fibres.

## 16. Light — sheen removed, angle 130.1/39.2, crest/shadow luma without clipping (2026-12-03)

The candidate display is the probe display with the Blinn sheen gain 0
(removed), relief tap 1, at the reference angle az 130.1° / el 39.2°. The
canonical plateau/groove/sphere field stays in document texels; the paint
band is the blue `#16227a` (the 007 blue luma reference) — the display law
is colour-independent, and the integrated look is the pink stroke.

The shipped sheen peaked at shade 1.514 (the G0 clip); the removed-sheen
candidate peaks 1.459 at 512² and 1.472 at 1024², under the 1.5 ceiling.
The limited (0.5) and glare (2) arms are reported in the JSON.

Gates PASS at both sizes. 512²: pick az 130.1° / el 40.5°, |L| 0.967;
crest p95 91.3, body 71.6, shadow p5 59.0 (contrast 32.3), zero pixels
≥254 or ≤1 in the wall windows. 1024²: pick 130.2° / 40.4°; crest p95
79.7, body 71.5, shadow p5 53.7 (contrast 26.0), no clip. The three sheen
arms barely differ on the 3-px step (crest p95 91.3 removed / 91.7 at 0.5
/ 93.3 at 2), so removing the sheen does not flatten the relief; the
reference's 252 p95 is the paper/fibre-gap highlight, not a specular crest.

Images: `results/light-{512,1024}-review.png` (sheen removed and 0.5 at
1:1, height at 1:1, shapes at 2× nearest, reference blue at 1:1). Raw:
`/tmp/agent-runs/009x-r4/final2/light-*`.

## 17. First integrated pink stroke — artist direction: pink, more fibres (2026-12-03)

Scene: the wavy pink reference scene, 512²/1024², Size 168, Dry 0,
Load 100, Fibers 0, strand field off; flags `height 1 hsmooth 1 linear 1
arctaper 1 chunk 1 chunkCount 31 tap 1 specGain 0 light ref` — the accepted
linear heights law, the G0 arc taper, the correlated clusters, the
sheen-removed display and the reference light.

```
node probe/run.mjs --gate props --flavor candidate --scene pink --sheet 512 \
  --sizePx 168 --strand 0 --height 1 --hsmooth 1 --linear 1 --chunk 1 \
  --chunkCount 31 --arctaper 1 --tap 1 --specGain 0 --light ref \
  --dry 0 --load 100 --line 0 --cell 0 ...
```

| size | ridges | paper | luma p50 | body px | relief peak | cost |
|---|---:|---:|---:|---:|---:|---|
| 512² | 18 @ 5.17 px | 0.057 | 83.6 | 136 | 0.206 | 3509 draws · 198.6M texels · 4 targets · 4 MiB |
| 1024² | 29 @ 6.34 px | 0.019 | 82.4 | 276 | 0.231 | 3509 draws · 465.7M texels · 16 MiB |

Reference pink: core 19 @ 4.26 px (full crop 31 @ 4.3), paper 0.073, luma
p5/50/95 93/144/253. The 512² resolved density is at the reference's CORE
metric; the 1024² is the 2× ladder point.

More fibres: 45 and 60 masses at 512² still resolve 18 ridges (45: 18 @
5.11; 60: 18 @ 5.11, paper 0.007). The shipped 5-nearest gather blends
2-row masses, so the visible ridge count is capped by the gather window,
not by the mass count; the 60-mass arm is a solid band and less like the
reference's separated ribbons.

Law tweaks measured in this pass: the chunk half-width is capped at 0.6×
the local mass pitch (dense fields do not merge; the sparse k ≤ 10 fixture
is unchanged), and the chunk level is independent of chunk size (full
0.35–1 range per mass; previously 2-row masses were pinned to 0.42–0.8,
which flattened the fast-fibre arm).

Honest visual read: the integrated pink is wavy, clustered and varied —
not the mechanical straight patch — but darker than the reference (body
luma p50 ~83 vs 144), with fewer pale lanes/finer ribbons, a gentler wave
and a chunkier outer silhouette. The artist's pick is the acceptance; no
G0 replacement; no shipped integration; no commit/push.

Images: `results/integrated-pink-512-review.png` (31 masses white/height,
2× detail, 60-mass arm, reference pink at 1:1) and
`results/integrated-pink-1024-review.png`. Raw:
`/tmp/agent-runs/009x-r4/integration/`.

---

## 18. Step 0 — the colour blotches: premise REFUTED, gate REPLACED; spike CLOSED (2026-12-04)

The handoff's §15 Step 0 was run in full. It fails, and it fails **structurally**
— not for a tunable reason. The step's own hypothesis (§11 cause 3) is refuted by
measurement, and the gate the step prescribes is invalid as written.

### 18.1 Effective config (identical for every arm)

```
node probe/run.mjs --gate props --flavor candidate --scene pink --sheet 512 \
  --sizePx 168 --strand 0 --height 1 --hsmooth 1 --linear 1 --chunk 1 \
  --chunkCount 31 --arctaper 1 --tap 1 --specGain 0 --light ref \
  --dry 0 --load 100 --line 0 --cell 0 [arm flags]
```

Fibers 0 (`--line 0 --cell 0`) and sheen 0 (`--specGain 0`) are already
satisfied in the base, so Step 0's remaining arms are the per-mass terms and the
paper. Control integrity: 512² reproduces §17 (18 @ 5.11 px, paper 0.063,
luma p50 83.9, body 133.74 px); 1024² reproduces the cost signature exactly
(3509 draws / 465.7M texels / 16 MiB). The neutral gate is byte-identical on
both mediums (acrylic `1379f37c / 5572b9d4 / f3726c85 / f015702d`, watercolor
`acd8c77f / 00c17168 / 9fc6aa60 / 7f317f48`).

**Sheet size is not a free parameter.** The reference stroke is 134 px tall
(`reference-pink.png` is 681×134). At 512²/sizePx 168 the candidate body is
133.74 px — the like-for-like point. At 1024² it is 303 px, i.e. 2.27× larger,
so any px-denominated band metric samples a different relative scale. Step 0 is
therefore gated at 512².

### 18.2 Arms — every one is null

| arm | change | hpStd | chromaStd | lumaBand | relief peak |
|---|---|---:|---:|---:|---:|
| base | — | 15.29 | 55.40 | 23.23 | 0.2014 |
| A | `level ≡ 1` | 15.29 | 55.73 | 23.22 | 0.2014 |
| B | `loadScale ≡ 1` | 15.29 | 55.38 | 23.21 | 0.2014 |
| C | `paper 0` (flat sheet) | 15.24 | 55.24 | 23.33 | 0.2014 |
| D | A + B | 15.29 | 55.70 | 23.20 | 0.2014 |
| E | A + B + C | 15.25 | 55.57 | 23.30 | 0.2014 |
| F | `emboss 0` | 15.28 | 54.67 | 23.18 | **0** |
| G | `vjflat` | 15.13 | 56.18 | — | 0.2014 |
| H | `flatgrain` | 15.15 | 55.04 | — | 0.2014 |
| I | `tap 0` | 15.29 | 55.40 | — | 0.2014 |

Nothing moves more than 0.15. Both controls demonstrably took effect: arm A's
JSON echoes `level 1..1 (mean 1)` (base `0.36..0.98`), and arm F reports
`relief peak 0`.

**§11 cause 3 is REFUTED.** The per-mass `level` (0.36–0.98) and `loadScale`
(0.68–1.0) are not the mosaic. Neither is the paper tooth, the emboss, the
value jitter, the grain, nor the relief tap.

### 18.3 The prescribed gate is invalid — and what replaces it

"Low-frequency (4–12 px band) noise ≤ the reference's" cannot be used as
written:

1. At 1024² it **passes spuriously** (lumaBand 17.18 vs the reference's 21.87)
   purely because the stroke is 2.27× larger.
2. At like-for-like 512² it **fails for the wrong reason** (23.23 vs 21.87): the
   unmasked band is dominated by open-paper gaps, not by film mottle. The
   candidate's core paper is 0.09 against a reference whose mid-body is 0.008.
3. Ink-masked (normalized convolution, paper excluded), the candidate's film is
   **2.3× SMOOTHER than the reference** — 7.20 vs 16.55 luma, 8.59 vs 20.96
   chroma. Removing tone variation moves it further from the target.

**Replacement gate (both parts required):**

- **Like-for-like stroke width** — the candidate body must match the reference's
  stroke height (134 px) before any px-denominated metric is compared.
- **Along/across anisotropy of the ink band field** — the mean normalized
  autocorrelation at lags 1..8 along the stroke versus across it. A scalar std
  is blind to whether its variance is STRUCTURE (strands coherent along the
  stroke) or GRAIN (isotropic mottle); this pair separates them.

| | paperFrac | ink luma band | ink chroma band | acAlong | acAcross |
|---|---:|---:|---:|---:|---:|
| reference pink | 0.08 | 16.55 | 20.96 | **0.882** | **−0.127** |
| reference blue | 0.03 | 21.00 | 9.17 | **0.818** | **−0.156** |
| candidate base 512² | 0.09 | 7.20 | 8.59 | 0.548 | **0.003** |
| candidate arm E | 0.10 | 6.59 | 8.99 | 0.542 | **0.002** |

Both references agree with each other and disagree with the candidate.
The reference's **negative** across-correlation is the periodic strand
signature (crest/valley alternation at the ~4.3 px pitch over lags 1–8). The
candidate's across-coherence is **zero**: its film has no strand structure at
all. Its only across-structure is 18 open-paper slashes; its film variance is
isotropic grain, and its 0.548 along-coherence is the stroke's own large-scale
drift, not strands.

### 18.4 Verdict — spike 009 CLOSED

**The per-dab gather ceiling is reached. A stroke-space carrier is required.**

Step 0 is the blocking gate the dossier requires before Step 1, and it failed
structurally rather than numerically. The candidate film is isotropic where both
references are coherent strands; the per-dab union is not stroke-invariant on a
curved stroke (009r, §6d), and Step 1's ridge-count test cannot restore
along-stroke strand identity on the wavy look. Steps 1–5 were **not** run: they
would be a third tuning round, which §12 and §16 explicitly forbid.

**Status: CLOSED — per-dab gather ceiling reached; stroke-space carrier
required.** No shipped integration, no commit, no push. The accepted G0 set
(§7), the fixture protocol (§9), the neutral identity digests (§13) and this
Step 0 measurement carry forward to spike 010.

### 18.5 Evidence

- Measurement script (new, the only change this round — no engine or workbench
  edit): `probe/measure-band.mjs`. Its `hp3Std` reads 17.66 on
  `reference-pink.png` against the dossier's 17.73, confirming the definitions
  match the ones 009s used.
- Raw arms: `/tmp/agent-runs/009-step0/{base,base512,armA..armI}/` (scratch;
  nothing was promoted to `results/` because the step failed).
- 1:1 crops: `/tmp/agent-runs/009-step0/base512/*-candidate-white.png` beside
  `reference/reference-pink.png`.

Harness note for the next spike: a zsh loop that expands a flag string
unquoted (`node run.mjs $COMMON $flags`) passes it as ONE argv token, so
`--gate` is never seen and the run silently falls back to `gate=neutral`. Every
arm of the first Step 0 attempt was therefore a neutral render wearing the
arm's name — the exact mislabeled-control failure §0 exists to prevent. Use
`${=VAR}` or an array, and assert the echoed gate on every arm.
