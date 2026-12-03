# Spike 008 — Verdict: Tip-Advected Fibre Field

**Revision 2 (2026-12-03).** Rev 1 used a mask derived from the UI screenshot and an
L = 4…32 sweep; both are rejected. The tip is now the authoritative
`reference/tip-random-dots.mask` (512² R8, 262 144 bytes,
`sha256 501d89cf…a33505`, Studio twin `tip-random-dots.webp` `a4b8a1c8…`), and the
along-stretch regime is L = 100…300 half-widths with a coherent across-warp. The
screenshot-derived mask stays only as a labelled control.

**Base:** main `7e7206d66` (2026-12-03). Probe-only; no shipped change.
**Mode:** real `WatercolorEngine` in headless Chrome (ANGLE/Metal, SwiftShader-
compatible), paper seed `0xc0ffee`, pinned mutation ids.

---

## 1. Verdicts

| # | Question | Verdict | Evidence |
|---|----------|---------|----------|
| 1 | Does stroke-space tip sampling turn the real stipple into continuous threads? | **VALIDATED** | bead lag 47 → none; lanes median **256 px** (p90 735) vs 6 px dots; runs scale with L; the shipped `+` sign stays fragmented (5 px runs) at the same L |
| 2 | Must `stampFS`/`reliefFS` change too? | **NO — bristle gather only** | the non-bristle textured path is byte-identical (`stamp` gate) |
| 3 | Minimal extra law for taper/wave | **across-warp only; life off** | warp 0.2 / along 1.1 / cells 0.5 gives coherent waves, swing 12.4 px p10-p90; cells 2 breaks threads; life not enabled per instruction |
| 4 | Shaped height vs coverage height for the emboss | **coverage height suffices; shaping is a −7 % dimmer option** | per-thread ridges in the relief field; sign-flip 0.083–0.093 vs dab 0.193; shaped arm gains no structure |
| 5 | Identity, variation, parity | **PASS** | 4/4 byte-identical mode-off; replay identical; two seeds differ; sheet ≡ layer structure |
| 6 | Product shape | **explicit "Fibre tip" mode, default off; the duty gap is the next tip, not a multiplier** | measured 0.255 row cover vs the reference's 0.88–0.93 |

**Bottom line.** With the real tip, the mechanism is no longer in doubt: the bead
chain is the tip re-sampled in the dab frame, and sampling the along axis at the
pixel's **stroke arc length** — `uAlongPx − q.y·uHalfWidthPx`, not the shipped
`+` which equals `2d − A` — turns the dot field into continuous, wavy threads whose
length is set by L. The previous run was not a law failure but a regime failure:
L = 4…32 maps each dot to a 5–40 px dash. At L = 150 (this tip, hw ≈ 46 px) the same
dots become 150–700 px threads.

What the law does **not** close is density: the 9.6 %-lit tip paints 25.5 % of the
stroke's texels, against the reference's 88–93 %. That gap is the tip's duty cycle,
not the sampling law, and it must be closed by a strand-shaped tip (below), never by
a coverage multiplier.

---

## 2. The winning law (exact diff)

Against `packages/efx-watercolor/src/playground/shaders.ts`, in
`bristleGatherSource`'s `tipMask` — the only law surface. The declaration must move
**below** `perlinFbm`/`noise1` (the fibre law calls them; the shipped `tipMask` sits
above them today). Untextured strokes never enter it (`uTipMix = 0`).

```diff
 float tipMask(vec2 uv){
   vec2 p = uv - uPoint;
   p.x *= uSheetAspect;
   vec2 q = vec2(dot(p, uAxis), dot(p, vec2(-uAxis.y, uAxis.x))) / uRadius;
-  q.y /= max(uTipAspect, 1e-3);
-  float a = uTipRotation;
-  vec2 tq = vec2(q.x * cos(a) - q.y * sin(a), q.x * sin(a) + q.y * cos(a));
-  float e0 = fract(sin(dot(uPoint, vec2(12.9898, 78.233))) * 43758.5453);
-  float e1 = fract(e0 * 63.7264 + 0.37);
-  vec2 suv = clamp(tq * 0.5 + 0.5 + (vec2(e0, e1) - 0.5) * uJitter, 0.0, 1.0);
-  float t = texture(uTip, suv).r;
+  // Fibre tip: the tip's ALONG axis is the pixel's stroke arc length. For the
+  // bristle gather uAxis is the NORMAL, so q.y = -(p·tangent)/radius and the
+  // dab-invariant arc length is uAlongPx - q.y·hw. (The shipped '+' is 2d - A:
+  // it re-times the sample with every covering dab d.)
+  float hw = max(uHalfWidthPx, 1.0);
+  float alongPx = uAlongPx - q.y * hw;
+  float across = q.x;
+  // Coherent wave: low frequency across so neighbouring threads move together;
+  // one fbm cycle per ~0.9 hw along (warpAlong 1.1).
+  across += uFibreWave * perlinFbm(vec2(across * 0.5, (alongPx / hw) * 1.1)
+                                   + uDisplaceSeed * 1.37);
+  // The tip's 512 rows map onto 2·L·hw px: a dot of height h becomes a thread
+  // of h·L·hw/256 px. Repeat along the stroke; the per-stroke V phase
+  // re-patterns the network. U is bounded ±5 % (the tip is an inscribed disc:
+  // a full-width U shift samples the empty corner and swings density 0.13..0.30).
+  vec2 suv = vec2(
+    across * 0.5 + 0.5 + (fract(uDisplaceSeed.x * 0.1131) - 0.5) * 0.10,
+    (alongPx / hw) * (0.5 / max(uFibreLength, 1e-3))
+      + fract(uDisplaceSeed.y * 0.0773));
+  float t = texture(uTip, fract(suv)).r;
   float th = uRough * 0.45;
   return smoothstep(th, th + 0.5, t);
 }
```

New recorded uniforms:

| Uniform | Meaning | Measured default | Range |
|---|---|---|---|
| `uFibreLength` | along stretch in half-widths; one tip height = 2·L·hw px | **150** | 100…300 (≤40 = dashes) |
| `uFibreWave` | across-warp amplitude in radius units | **0.2** | 0…0.25 |

The seed is the existing bristle-set-derived `uDisplaceSeed` (no new RNG draw, exact
on re-bake). `uTipRotation` is **ignored** in fibre mode (the stroke defines the
thread axis); `uTipAspect` is not applied to the along axis (the stretch replaces it).
The clamp frame (`suv.y` without a phase, mapped from the stroke start) is only valid
for strokes shorter than 2·L·hw — at L = 150 that is 14 000 px, so **repeat is the
shipped choice**; a phase > 0.5 under clamp paints nothing (measured rev 1).

No prefilter, no life gate: the 5-tap along-v max was a rev-1 rescue for a 19 %-lit
screenshot mask; with the real tip it cannot densify across threads (the gaps are
across the tip, not along a column). Life was not re-enabled (instruction C).

---

## 3. Probe scene and the authoritative tip

- Tip: 450 seeded dots, mostly 2.4–10 px diameter, a few 15–24 px blobs, soft circular
  envelope, **9.56 %** of the mask > 0.5 (measured on the shipped bytes; mean 9.65 %).
  The screenshot-derived mask (19 % lit) is kept only as `--tip artist` control.
- Sheet 1024², cold paper, colour `#e06a52`, canonical size 80 px (**engine scale 1**),
  recorded tip multiplier 0.15 → dab spacing **46.87 px**, 15 dabs over 656 px.
- Half-width verified from the dab tap: radius median **0.09** sheet units × 1024 =
  **hw ≈ 46 px**. Thread width at this size = `dot_u · 2·hw/512` ≈ `dot_u · 0.18` px:
  2.4–10 px dots → 0.43–1.8 px threads; 15–24 px blobs → 2.7–4.3 px.
- Canvas size: 64 px is the same render as 80 px by construction
  (`sizeToEngineScale` is flat 32…80 px); the true small arm is **24 px** (scale 0.75).

**Evidence sheets** (all in `results/`):

| File | Contents |
|---|---|
| `compare-baseline-candidate-reference.jpg` | reference / baseline / winner / winner+emboss, stacked |
| `q1-L-sweep.jpg` | baseline and L = 8 / 100 / 150 / 200 / 300 (warp 0, the dash control) |
| `warp-grid-along1.1.jpg`, `warp-grid-along2.8.jpg` | 18-arm warp grid (warp × along × cells) |
| `emboss-compare.jpg`, `emboss-relief-fields.jpg` | coverage vs shaped height, and the per-thread height fields |
| `size-default.jpg`, `size-raking.jpg` | 24 / 64 / 256 / 1024 px on both lights |

---

## 4. Q1 — Continuity and the L regime

### 4.1 The bead period disappears

Autocorrelation of the **high-passed** along profile (12-px box mean removed), core of
the stroke, size 80:

| Arm | bead lag (px) | autocorr peak | along mass CV |
|---|---:|---:|---:|
| baseline (shipped dab space) | **47** | **0.865** | 0.276 |
| fibre L=8 (dash control) | none | 0.654 | 0.385 |
| fibre L=100 | none | 0.413 | 0.104 |
| fibre L=150 | none | 0.402 | 0.088 |
| fibre L=200 | none | 0.392 | 0.047 |
| fibre L=300 | none | 0.365 | 0.053 |

The lag equals the measured dab spacing 46.87 px to the pixel. Every fibre arm has
**no periodic peak**, and the along mass variation collapses as L grows — the field
stops bulging at dab cadence.

### 4.2 L sets the thread length (the dash bug, measured)

`q1-L-sweep.jpg`; lanes measured as connected coverage components on the full stroke
(threshold cov > 40, width ≥ half height):

| Arm | lane length p10 / median / p90 (px) | ink run (row median) | paper |
|---|---:|---:|---:|
| baseline (dab) | 4 / **6** / 9 (dots) | 3 | 0.458 |
| L=8 | — (dashes) | 26 | 0.724 |
| L=100 | — | 136 | 0.630 |
| L=150 (warp 0) | 77 / **254** / 737 | — (row runs degenerate: a row is all-in or all-out) | 0.635 |
| L=150 (warp 0.2) | 33 / **256** / 735 | 18 | 0.622 |

At L = 150 the tip's own dot heights (6–24 px) become 162–648 px threads; the
distribution matches the reference's 200–600 px. L = 8 is the rejected dash regime:
its row runs are 26 px and its paper fraction is the worst of the sweep.

### 4.3 The sign is still the law

Same tip, same L = 150, warp 0, only the along expression swapped (compile-time):

| Arm | ink run | gap run | row cover | paper |
|---|---:|---:|---:|---:|
| **ARC** `uAlongPx − q.y·hw` | lanes 254 px median | 2 | 0.430 | 0.635 |
| shipped `uAlongPx + q.y·hw` | **5** | 2 | 0.606 | 0.546 |

The shipped sign produces a **dense, fragmented blotch** — no long threads at any L,
because it re-times the sample by 2Δd between covering dabs. It also removes the bead
period (lag none), so *the autocorrelation alone is not sufficient evidence*; the lane
length is.

### 4.4 Warp grid (L = 150)

18 arms: warp {0, 0.10, 0.20} × warpAlong {1.1, 2.8} × warpCells {0.5, 1, 2}.

- **warp 0**: ruler-straight lanes (rejected by the brief); swing 0.5 px.
- **warp 0.10–0.20, cells 0.5–1**: coherent wavy lanes, no breaks; the across
  phase moves neighbouring threads together. Winner: **0.20 / along 1.1 / cells 0.5**,
  swing **12.4 px p10-p90** (0.27 hw; the reference's 26.8 px on hw 80 is 0.33 hw).
- **cells 2**: lanes break into wavy dashes/clumps (bead peak rises to 0.56, along CV
  0.17) — rejected.
- **along 2.8**: visually nervous zigzags; kept out of the default.

The measured lane wavelength at along 1.1 is ~212 px on the longest lane (the warp
field's base octave is hw/1.1 ≈ 42 px; the low fbm octave dominates), against the
blue reference's 52.6 px. The wave is *coherent and gentler* than the reference; the
along frequency is a look parameter, not a correctness one.

---

## 5. Q2 — Pathway

`results/stamp-random-dots-stroke-arc-repeat-default-L150-s1.json` — the non-bristle
textured round brush with the same tip: baseline vs candidate **byte-identical**
(`025c346f / ab3a5dcc / relief 545c9dc5`). The plain `stampFS`/`reliefFS` path has no
along uniform, and the law reaches only the bristle gather. Minimal surface confirmed;
legacy textured strokes of every brush keep their bytes.

---

## 6. Q3 — Wave, taper, life

- **Taper and ragged ends come from the tip itself**: each thread is one or more dots
  stretched along v, so its ends are the dot's own soft contour. No life gate needed.
- **The across-warp is the minimal extra law** (two constants + one amplitude), and it
  is what turns ruler lanes into fibres.
- **Life was not enabled**, per the instruction to measure the tip-only version first.
  Rev 1's life measurement (screenshot tip) showed it costs 17 % row cover and 6 points
  of paper: a density control, not a taper control — do not add it to the default.

---

## 7. Q4 — Emboss: per-thread height, artifacts, sizes

The height is the **shaped thread field**, never the raw stipple: `uAmount · coverage`
already carries the advected tip, so each thread has its own height ridge
(`emboss-relief-fields.jpg`). A sharpened variant (shape 2: `b²` of the raw tip value
with 007's along fray) was built and measured as the "triangular cross-section" arm.

| Arm (size 80, emboss 8, default light) | relief peak | mean \|shade\| | p95 | max | sign-flip |
|---|---:|---:|---:|---:|---:|
| baseline (dab space) | 0.1373 | 2.192 | 10.3 | 29.7 | 0.193 |
| fibre, coverage height | 0.2238 | 2.243 | 13.0 | 40.3 | **0.0926** |
| fibre, shaped height (shape 2) | 0.1973 | 2.088 | 12.3 | 34.0 | **0.0826** |

Size ladder (fibre, shape 2, default light):

| Canonical px | engine scale | ridges | pitch | relief peak | mean \|shade\| | sign-flip |
|---|---:|---:|---:|---:|---:|---:|
| 24 | 0.75 | 10 | 6.6 | 0.214 | 2.268 | 0.0872 |
| 64 (= 80 by the flat band) | 1.00 | 17 | 6.8 | 0.197 | 2.088 | 0.0826 |
| 256 | 1.256 | 29 | 7.0 | 0.170 | 1.767 | 0.083 |
| 1024 | 2.374 | 111 | 9.7 | 0.021 | 0.904 | 0.0307 |

- **No violent speckle at any size or light.** The fibre field's emboss sign-flip rate
  is half the dab field's at 80 px (0.083 vs 0.193) and falls to 0.03 at 1024 px.
- **Raking light** (elevation 15°) adds ~6 % mean shading at 24–256 px and is identical
  at 1024 px. No new artifact.
- **Per-thread highlight/shadow** is present: the relief field is a set of separated
  ridges with tapered ends; the shade residual is non-zero on both flanks, and the
  paper between threads stays unlit (no uniform painted background).
- **Scale coarsening (the one artifact).** At 1024 px the 512² tip is magnified over a
  much larger footprint: threads become a handful of 30–40 px ribbons, the tip's dot
  count across drops, and the emboss collapses (relief peak 0.224 → 0.024; mean |shade|
  2.24 → 0.90). This is the shipped per-dab thickness/supersampling law, not the fibre
  law; a real product would couple thread count to size or allow a larger tip.
- **Shaped vs coverage height:** shaping is 7 % dimmer, slightly fewer flips, and gains
  no structure at 256/1024 px. **Recommend the coverage height** (no extra uniform);
  the shaped arm remains available if the artist wants a crisper crest at small sizes.

---

## 8. Q5 — Identity, determinism, variation, parity

### 8.1 Mode-off identity (candidate `tipmode=dab` vs the main tree), real tip

`results/neutral-random-dots-dab-arc-repeat-x.json` — **4/4 byte-identical**:

| Case | transparent | white | relief |
|---|---|---|---|
| untextured acrylic | `fbad84ea` | `398265f4` | `545c9dc5` |
| textured acrylic (real tip) | `759b583f` | `8d6075ab` | `545c9dc5` |
| watercolor `round` | `f152b2d3` | `e7a1cdde` | `545c9dc5` |
| watercolor + tip | `025c346f` | `ab3a5dcc` | `545c9dc5` |

Under `tipmode=stroke` the same identity holds for the paths the law must not touch:
untextured `fbad84ea / 398265f4` and watercolor `f152b2d3 / e7a1cdde`, baseline =
candidate.

### 8.2 Determinism and per-stroke variation

| Run | transparent / white |
|---|---|
| `cand-a` (mutation `0x8a01a1`) | `5f476d64 / 46d359d7` |
| `cand-a` replay (same stroke, new engine) | `5f476d64 / 46d359d7` — **identical** |
| `cand-b` (mutation `0x8a01b2`, shorter) | `706ae855 / 81f7f2fa` — **differs** |

The seed is the bristle-set-derived `uDisplaceSeed` (the Fiber displacement's own):
record-derived, no extra RNG draw, identical on every re-bake. The across phase is
bounded to ±5 % because a full-width U shift swings a stroke's density 0.13…0.30 (the
tip is an irregular 9.6 % stipple); the V phase is free and does the re-patterning.

### 8.3 Live vs stroke-layer merge

`results/parity-random-dots-stroke-arc-repeat-default-L150-s1.json`:

| | ink run | gap | row cover | paper | ridges | pitch | mean \|shade\| |
|---|---:|---:|---:|---:|---:|---:|---:|
| sheet (`edgeFade 0`) | 18 | 30 | 0.255 | 0.622 | 18 | 6.4 | 2.243 |
| layer (`edgeFade 0.001`) | 18 | 30 | 0.255 | 0.682 | 18 | 6.4 | 1.142 |

The **thread structure is identical** — both arms read the same gather field. The
layer arm is dimmer because the stroke-layer merge weights film and relief by its own
lateral alpha (spike 006's law).

---

## 9. Q6 — Product shape, duty, and the next tip

**Recommendation: an explicit "Fibre tip" mode on textured tips, default OFF.**
Mode off is byte-identical by construction; no recorded stroke moves. The law changes
the mark's character and density, so it must be a choice, not automatic.

Minimal recorded bag:

| Parameter | Default | Range | Why |
|---|---:|---|---|
| `fibreLength` (L) | 150 | 100…300 | thread length; ≤40 is the rejected dash regime |
| `fibreWave` | 0.2 | 0…0.25 | coherent across-warp; 0 = ruler lanes (rejected) |
| seed | bristle-set | — | per-stroke re-patterning; record-derived, no new field |

Fixed internals: repeat + V phase; across cells 0.5; along 1.1; U phase ±5 %; no life;
no prefilter; no rotation. UI proposal (not implemented): a `Fibre tip` toggle plus
`Length` and `Wave` steppers in the existing tip section.

### Duty: measure, do not compensate

| Metric (core of the stroke) | Reference blue | Reference pink | This tip, L150 |
|---|---:|---:|---:|
| ink run median | 15 px | 6 px | 18 px |
| gap run median | 2 px | 1 px | **30 px** |
| painted fraction of a row | ~0.88 | ~0.93 | **0.255** |
| paper fraction | 0.027 | 0.073 | **0.622** |
| ridges across | 13 @ 12.4 px | 31 @ 4.3 px | 17 @ 6.8 px |

So the threads are the right *length* and roughly the right *width/count*, but the
stroke is **~3.5–4× emptier** than the reference: the 9.6 % tip's white duty becomes
the painted duty, exactly as the brief predicted. Density must come from the tip:
the next design needs **white strands forming continuous lanes** (roughly 60–90 % lit
along 13–20 lanes, 2–4 px wide at the stroke scale, with 1–2 px gaps), not more dots —
and never a coverage/fiber multiplier (the 2026-11-28 transparency bug stays dead).
The earlier 1800-dot / 15 % tip was rejected in Studio as too dense; strand-shaped
coverage is the way to raise duty without that look.

---

## 10. Proposed live UAT rows (implementation quick)

1. **Mode off — unchanged.** Textured acrylic, Fibre off: a stroke is pixel-identical
   to the current build (saved and fresh strokes).
2. **Untextured acrylic unchanged.** Fibre off: identical.
3. **Watercolor unchanged.** Textured watercolor stroke: identical.
4. **Import the real tip.** `tip-random-dots.import.png` imports and shows the dot
   field; the Studio-stored webp hashes to `a4b8a1c8…`.
5. **Continuity.** Fibre on, Length 150: the dots read as continuous threads with
   tapered ends; no repeating blob clusters along the stroke at 100 % and 200 %.
6. **Dash control.** Length 8: short flat dashes; Length 150: threads — the difference
   must be obvious on the same stroke.
7. **No bead period.** Sweep Length 100/150/200/300: no chevron/bead/moiré at any L.
8. **Wave.** Wave 0 → ruler lanes; Wave 0.2 → coherent waves, neighbouring threads
   move together, no breaks or clumps.
9. **Variation.** Two consecutive strokes: the thread network differs; a replay of
   the same stroke (undo/redo) is identical.
10. **Emboss and sizes.** Emboss 8 at 24 / 256 / 1024 px, default and raking: the lit
    field follows the threads, no violent speckle; note the dimmer emboss and coarser
    threads at 1024 px (expected).
11. **Bake parity.** Undo/redo and project reload replay a Fibre stroke identically;
    the layer path (Edge transparency > 0) shows the same thread structure, dimmer.

---

## 11. What this spike cannot prove

- The engine **lifecycle** calls (live pointer vs scripted end, bake replay, the layer
  merge wiring) — implementation-quick gates.
- The artist's **judgement** of the look. The mechanism and the regime are measured;
  the remaining gap is duty (the tip) and gloss (spike 007), not continuity.
- The **wave** is gentler than the reference blue (measured wavelength ~212 px vs
  52.6 px); the along frequency is a look decision for UAT, not a correctness claim.
- The **1024 px coarsening** is a tip-resolution limit of this law (a fixed 512² tip
  stretched over a much larger footprint), not solved here.
- The real mask's **dot size distribution** was not re-measured pixel-by-pixel (the
  geometry above is the spec that generated it); the duty numbers are measured from
  the rendered stroke.

---

## 12. Files

```
008-tip-fibre-field/
  README.md                        frontmatter, research, how to run, trail, limits
  VERDICT.md                       this document (rev 2)
  reference/
    tip-random-dots.mask           AUTHORITATIVE 512² R8 tip (sha256 501d89cf…)
    tip-random-dots.webp           Studio storage twin (sha256 a4b8a1c8…)
    tip-random-dots.import.png     Studio-import twin for live testing
    tip-random-dots.preview.png    preview
    artist-tip.png                 screenshot-derived CONTROL ONLY
    artist-tip-derived.png         the control's 512² mask
    artist-bead-strokes.png        the artist's bead-chain screenshot
    brush-emboss.png               spike 007's reference
  probe/
    realmask.generated.ts          base64 of the authoritative mask (probe only)
    tipmask.generated.ts           base64 of the screenshot control (probe only)
    derive-tip.py                  (control only) screenshot → mask
    probe.ts                       two-engine probe, all gates
    run.mjs                        esbuild + headless Chrome driver
    index.html                     the probe page
  patches/shaders.diff             workbench vs main — the law, as a patch (the record)
  patches/Engine.diff              workbench vs main — probe uniforms/bindings
  workbench/                       THROWAWAY copy of packages/efx-watercolor/src (gitignored)
  results/
    neutral-random-dots-dab-arc-repeat-x.json          identity, 4/4 identical
    q1-random-dots-stroke-arc-repeat-default-L150-s1.json       L sweep (warp 0)
    q1-random-dots-stroke-shipped-repeat-…-g150___.json         the + sign control
    sweep-…-g150_0_0.10_0.20_1.1_2.8_0.5_1_2.json               warp grid
    sweep-…-cf-L150-w0|w0.2-…png                                full-stroke lanes
    emboss-random-dots-stroke-arc-repeat-default-L150-s1.json   height arms
    size-random-dots-stroke-arc-repeat-{default,raking}-L150-s1.json
    ids-random-dots-stroke-arc-repeat-default-x.json
    parity-…-L150-s1.json / stamp-…-L150-s1.json
    compare-baseline-candidate-reference.jpg
    tip-authoritative.jpg
    q1-L-sweep.jpg / warp-grid-along1.1.jpg / warp-grid-along2.8.jpg
    emboss-compare.jpg / emboss-relief-fields.jpg
    size-default.jpg / size-raking.jpg
```

The workbench is disposable and gitignored; `patches/*.diff` against the base commit is
the record. Raw per-arm PNGs are gitignored too (regenerated by the gates).
