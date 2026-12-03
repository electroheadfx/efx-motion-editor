# Spike 008 — Verdict: Tip-Advected Fibre Field

**Status: CLOSED — INVALIDATED for the fibre look. One transferable law delivered to a
quick.**
**Base:** main `7e7206d66` (2026-12-03). Probe-only; no shipped change.
**Tip:** the authoritative `reference/tip-random-dots.mask` (512² R8, 262 144 bytes,
`sha256 501d89cf…a33505`, 9.56 % lit; Studio twin `tip-random-dots.webp` `a4b8a1c8…`).
The screenshot-derived mask is a labelled control only.
**Artist decision (2026-12-03):** the fibre look is rejected; the hairs will be explored
separately. No more tip variants, law tweaks or strand work in this spike.

There are exactly two findings. The first is negative and closes the look. The second
is positive and is the spike's one deliverable: textured tips stop repeating at the dab
period.

---

## Finding A — NEGATIVE: the tip-advection field cannot reach the reference

The law works mechanically — dots become continuous, wavy lanes (lane median 256 px at
L = 150, p90 735, no bead period) — but the result is not the reference's fibre paint at
any tested parameterisation, for four structural reasons.

### A1. At the reference's duty the tip paints sparse uniform noodles

Same stroke, same scene, the authoritative tip at L = 150, warp 0.2 / along 1.1 / cells
0.5, size 80 px (hw ≈ 46 px):

| Metric (stroke core) | Reference blue | Reference pink | Candidate |
|---|---:|---:|---:|
| painted fraction of a row | ~0.88 | ~0.93 | **0.255** |
| paper fraction | 0.027 | 0.073 | **0.622** |
| median gap between lanes | 2 px | 1 px | **30 px** |
| median ink run | 15 px | 6 px | 18 px |
| lanes across / pitch | 13 / 12.4 px | 31 / 4.3 px | 17 / 6.8 px |

`tipMask` multiplies the gather coverage, so the tip's white duty IS the painted duty.
The 9.6 % tip paints a quarter of the stroke with paper-wide gaps: sparse noodles, not
ribbons. The lane length and width are close to the target; the density is not.

### A2. A denser tip saturates into a flat band in Studio

Artist observation (2026-12-03, Studio): raising the tip's coverage does not approach
the reference — it fills the paper between lanes and the stroke reads as a flat band.
The reference's look depends on *separate* threads with paper valleys, not on a higher
average coverage. (The earlier 1800-dot / 15 % tip was rejected as too dense; the real
450-dot / 9.6 % tip is too sparse. There is no middle setting that produces the
reference's lanes + valleys.)

### A3. The lanes are uniform, non-merging and matte

- **Uniform:** one dot becomes one lane. There is no per-strand load (paint quantity),
  no start/end taper beyond the dot's own contour, and no merge/overlap law between
  lanes. Every lane has the same character for the whole stroke.
- **Non-merging:** lanes never combine into wider ribbons or split; the field is a 2-D
  lookup with one sampling frame for the whole stroke, so there is no strand identity
  to merge or order.
- **Matte:** the film has no per-strand sheen. The reference's gloss is a strand-level
  illumination (spike 007 §7: a 6–10× thread-scale and ~20× highlight-contrast gap),
  not a cross-section the emboss can recover. The emboss is per-thread and speckle-free
  (sign-flip 0.083 vs the dab field's 0.193), but it is dim and not gloss.

### A4. The size ladder collapses at 1024 px

Fibre arms, shape 2, default light (both lights agree at 1024):

| Canonical px | engine scale | lanes across / pitch | paper | relief peak | mean \|shade\| |
|---|---:|---:|---:|---:|---:|
| 24 | 0.75 | 10 / 6.6 | 0.548 | 0.214 | 2.268 |
| 64 (= 80 by the flat band) | 1.00 | 17 / 6.8 | 0.622 | 0.197 | 2.088 |
| 256 | 1.256 | 29 / 7.0 | 0.681 | 0.170 | 1.767 |
| 1024 | 2.374 | 111 / 9.7 | 0.773 | **0.021** | **0.904** |

At 1024 px the fixed 512² tip is magnified over a much larger footprint: threads become
a handful of 30–40 px ribbons, the count across drops, and the emboss collapses
(0.224 → 0.024; the shipped per-dab thickness/supersampling law contributes). The field
has no size-invariant thread structure.

**Conclusion A.** The field is structurally wrong for real fibre paint: it has no
per-strand load, taper or merge, and no strand-level sheen; its density is the tip's own
white duty; its scale is the tip's magnification. No tip parameterisation changes that
family. The fibre look is **INVALIDATED**.

### Evidence kept (no new images generated)

| File | Contents |
|---|---|
| `results/compare-baseline-candidate-reference.jpg` | reference / dab baseline / candidate / candidate+emboss |
| `results/q1-L-sweep.jpg` | L = 8 / 100 / 150 / 200 / 300 (warp 0) |
| `results/warp-grid-along1.1.jpg`, `warp-grid-along2.8.jpg` | the 18-arm warp grid |
| `results/size-default.jpg`, `size-raking.jpg` | the 24 / 64 / 256 / 1024 ladder, both lights |
| `results/emboss-compare.jpg`, `emboss-relief-fields.jpg` | height arms and per-thread field |
| `results/tip-authoritative.jpg` | the real tip, its threshold, its Studio twin |
| `results/*.json` | every gate's numbers (duty, L sweep, sizes, identity, parity) |

The L sweep (warp 0): baseline bead lag 47 / peak 0.865; every fibre arm no bead peak.
Lane components at L = 150: p10 77 / median 254 / p90 737 px; at warp 0.2:
p10 33 / median 256 / p90 735 px, swing 12.4 px p10-p90, wavelength ~212 px.

---

## Finding B — POSITIVE: stroke-anchored tip sampling removes the dab-period repetition

The shipped `tipMask` samples the tip in the **dab** frame: `q` is relative to `uPoint`,
and a per-dab jitter is keyed on `uPoint`. Every overlapping dab re-prints the motif, so
the film carries the dab cadence — measured on the textured baseline as an along-profile
autocorrelation peak at **lag 47 px = the dab spacing** (r 0.865).

The fix is to sample the tip's **along** axis from the pixel's dab-invariant arc length.
For the bristle gather `uAxis` is the stroke NORMAL, so `q.y = −(p·tangent)/radius` and
`q.y·uHalfWidthPx = dab − arc`; the arc length is therefore

```
alongPx = uAlongPx − q.y·uHalfWidthPx        (dab-invariant)
suv.y    = alongPx / (2·hw) + perStrokePhase
```

With that sampling the along autocorrelation shows **no bead period at any L**, and the
motif repeats at 2·hw (the tip's own period) instead of at the dab spacing. This is the
spike's transferable result.

### The sign finding

The shipped fibre laws (`fiberLane`, the smear's along coordinate) use
`uAlongPx + q.y·uHalfWidthPx`, which equals `2·dab − arc`: it changes with every covering
dab and re-times the sample. Measured at L = 150, same tip, same stroke, only the sign
swapped:

| Arm | along runs | row cover | paper |
|---|---:|---:|---:|
| **minus (arc length)** | continuous lanes, median 254 px | 0.430 | 0.635 |
| shipped plus (`2·dab − arc`) | fragmented, **5 px** row runs | 0.606 | 0.546 |

The `+` form also loses the bead peak (at very large stretch) while staying fragmented —
so the autocorrelation alone is not sufficient evidence; the lane length is. The quick
must use the **minus** form.

### The phase source

The per-dab hash of the shipped law is replaced by a **per-stroke phase** derived from
the existing bristle-set seed (`uDisplaceSeed`, itself record-derived — no extra RNG
draw, exact on re-bake). The across phase is bounded to ±5 % (the tip is an inscribed
disc: a full-width across shift samples the empty corner and swings density 0.13…0.30);
the along phase is free and re-patterns the motif. Measured: replay byte-identical
(`5f476d64 / 46d359d7`), two different strokes differ (`706ae855 / 81f7f2fa`).

### Scope caveats (binding for the quick)

- **Across stays in the dab frame.** Only the along axis is stroke-anchored; `q.x` is
  still computed from the dab centre and normal. The measured bead period is gone; a
  per-dab across shift remains as a small residual.
- **No L compression in the quick.** The along stretch is fixed at one tip height per
  2·hw px. L is the rejected fibre-look parameter; the quick must not ship it.
- **Tip rotation/aspect semantics are decided by UAT.** In the probe the fibre law
  ignored `uTipRotation` and did not apply `uTipAspect` to the along axis. The quick
  must choose explicitly (keep, ignore, or re-apply) and record the decision.
- **Bristle gather only.** The plain `stampFS`/`reliefFS` path has no along uniform and
  stays byte-identical (`025c346f / ab3a5dcc`, both arms). Legacy/untextured/watercolor
  paths keep their bytes.

**Conclusion B.** Stroke-anchored tip sampling is correct, minimal and transferable: it
removes the dab-period repetition without a coverage change, with a per-stroke phase and
a one-line sign fix. **Delivered to a quick.**

---

## Quick handoff

**Goal.** Textured acrylic strokes show a continuous motif instead of oval chains
repeated at every dab. No density change, no L, no new look.

**Law snippet** (product form; the flag-off path must compile the shipped expressions
verbatim):

```glsl
float tipMask(vec2 uv){
  vec2 p = uv - uPoint;
  p.x *= uSheetAspect;
  vec2 q = vec2(dot(p, uAxis), dot(p, vec2(-uAxis.y, uAxis.x))) / uRadius;
  // Stroke-anchored along axis: q.y·hw = dab − arc, so the dab-invariant arc
  // length is uAlongPx − q.y·hw. (The shipped fiber laws use '+': 2·dab − arc.)
  float hw = max(uHalfWidthPx, 1.0);
  float alongPx = uAlongPx - q.y * hw;
  // Per-stroke phase, not the per-dab hash. Across is bounded (inscribed disc);
  // along is free.
  vec2 suv = vec2(
    q.x * 0.5 + 0.5 + (fract(uDisplaceSeed.x * 0.1131) - 0.5) * 0.10,
    alongPx / (2.0 * hw) + fract(uDisplaceSeed.y * 0.0773));
  float t = texture(uTip, fract(suv)).r;
  float th = uRough * 0.45;
  return smoothstep(th, th + 0.5, t);
}
```

**Uniforms / state.**
- Existing: `uAlongPx`, `uHalfWidthPx` (already in the bristle gather).
- Phase: derive from the existing record-derived `uDisplaceSeed` (no new RNG draw).
- Flag: a **recorded per-stroke flag** (uniform), default off. Off = the shipped
  `tipMask` expressions, byte-identical; on = the stroke-anchored sampling. The flag
  must ride the stroke so a re-bake is exact.
- Do not add an L/uniform stretch; do not add a coverage/fiber multiplier.

**Expected Studio change.** On textured acrylic strokes, the tip's motif repeats along
the stroke at one tip height per 2 half-widths instead of at the dab spacing; the
"oval chains" / bead cadence disappears. The mark's density, colour and coverage are
unchanged (the tip's own duty), and untextured/watercolor strokes are untouched.

**Identity contract.** Flag off → every existing textured stroke is byte-identical.
Untextured acrylic and watercolor are byte-identical in both flag states (measured:
`fbad84ea / 398265f4` untextured, `f152b2d3 / e7a1cdde` watercolor). The non-bristle
stamp path is byte-identical (`025c346f / ab3a5dcc`).

**UAT targets.**
1. Textured acrylic at **64 / 256 / 1024 px** (note: canonical 32…80 px is a flat band,
   so 64 ≡ 80 by construction; 24 px is the true small arm if a size below the band is
   wanted) — the motif is continuous, no dab cadence at any size.
2. **Custom tip** (`tip-random-dots.import.png`) and **built-in textured tips** — both
   show the continuous motif; no oval chains.
3. **Flag off identity** — a saved project's textured stroke replays pixel-identical.
4. Re-bake/reload — the same stroke, same flag, identical (the phase is record-derived).
5. Live vs committed (stroke-layer merge) — the same motif structure.

---

## Closure

- **Fibre look:** INVALIDATED by the artist (2026-12-03). The evidence above is kept;
  no further tip variants, law tweaks or strand work in this spike.
- **Delivered result:** the anti-step (stroke-anchored tip sampling) law, handed to a
  quick. This is the spike's only adopted outcome.
- **Bristle-strand engine:** deferred. The artist will explore the hairs separately;
  proposed as spike 009. The 007 reference image
  (`007-emboss-fiber-lanes/reference/brush-emboss.png`) is preserved.
- **Main tree:** untouched. The workbench patch is `patches/shaders.diff` +
  `patches/Engine.diff`; `workbench/` and raw PNGs are gitignored.

## Files

```
008-tip-fibre-field/
  README.md                        frontmatter (verdict INVALIDATED), research, trail, limits
  VERDICT.md                       this document
  patches/shaders.diff             workbench vs main — the law (the record)
  patches/Engine.diff              workbench vs main — probe uniforms/bindings
  probe/                           two-engine probe, all gates (reproducible; not part of the handoff)
  reference/                       authoritative tip + control + 007 reference
  results/                         evidence JSONs, the kept sheets; raw PNGs gitignored
```

The workbench is disposable; the patch against the base commit is the record.
