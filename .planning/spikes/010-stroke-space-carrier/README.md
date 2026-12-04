---
spike: 010
idea: stroke-space-carrier
name: stroke-space-carrier
type: standard
validates: "Given a scripted acrylic stroke with a fixed per-stroke seed, when the fibre lattice is evaluated in the stroke's anchored frame (arc = uAlongPx − q.y·uHalfWidthPx) and rasterized ONCE over the stroke's arc instead of per dab, with the existing per-bristle reservoir rows as the state source, then the film carries per-strand identity with along-stroke coherence (acAlong ≥ the reference's, acAcross negative like the reference's), per-strand load depletion and dropout, a union merge in stroke space, frayed staggered entry/exit, a size-invariant pitch, and byte-identical replay with the flag off"
verdict: CLOSED ✗ (2026-12-04) — the one-shot stroke-space lattice + G0 relief port is rejected; relief paused; no shipped change. The forward grain sweep in this folder is a different law, handed to spike 011.
related: [007, 008, 009]
tags: [webgl2, acrylic, bristles, strands, stroke-space, carrier, arc-length, spike-010]
---

# Spike 010 — Stroke-space carrier

**Status: CLOSED ✗ (2026-12-04).** The spike closed on the stop condition
below: the accepted G0 relief law cannot be ported to the one-shot
stroke-space raster, and the per-arc thickness amount design was not approved.
Relief is paused; no shipped change. This spike existed because spike 009
closed with a measured ceiling. Read `../009-bristle-strand-engine/VERDICT.md`
§18 first, then §12 Option B and §6d (009r) — the three sections that made this
spike necessary.

Base: to be taken from `dev` when the work starts. No shipped change during the
spike. The workbench is a throwaway copy; the patch against the base commit is
the record.

## Why this spike exists

The per-dab gather cannot produce separated strands on a curved stroke. Two
independent lines of evidence, both measured:

1. **009r** — the per-dab union re-lands the bristle lattice at a slightly
   different document coordinate in every overlapping dab, so the union of ~100
   dabs fills every gap. Fine fibre stripes appeared only at the two stroke
   ends, where one or two dabs cover a texel.
2. **009 §18 (Step 0, 2026-12-04)** — the candidate's *film* has **zero**
   across-stroke coherence (acAcross 0.003) where both references are strongly
   periodic (pink −0.127, blue −0.156). Its film variance is isotropic grain;
   its only across-structure is 18 open-paper slashes. Every tone, paper,
   emboss, jitter, grain and tap arm was null.

The reference's structure is **coherent strands**, and no per-dab parameter
reaches it. The carrier has to live in stroke space.

## What to build

A **one-shot stroke-space deposit**:

- Evaluate the fibre lattice in the stroke's **anchored** frame — the same
  dab-invariant arc coordinate the shipped tip already uses
  (`alongPx = uAlongPx − q.y·uHalfWidthPx`, quick `261203-h8x`; the **minus**
  form is the law — the plus form re-times every dab and fragments the lanes).
- **Rasterize once** over the stroke's arc, not once per dab. This is the whole
  point: one evaluation means the lattice cannot be re-landed per dab, so it
  cannot weld.
- Keep the **existing per-bristle reservoir rows** as the state source — load,
  pigment, pickup, value jitter. Do not invent a new per-strand table; the
  carrier rows already own exactly the state a strand needs.
- **Across** must move into the stroke frame too. 009's anchored tip fixed
  `along` only and left `across` in the dab frame — that residual is the weld's
  root. Use the stroke's own tangent (`uTipStrokeAxis`) and curvature
  (`uTipCurvature`), already bound in `bindGather`, so a fixed/follow angle
  cannot shear the lanes into a fan on curves.

The four properties the artist requires must be **real**, not faked by draw
order: per-strand load with dropout, frayed staggered entry/exit, union merge in
stroke space, and strand-level sheen.

## The gate that replaces 009's

009 §18.3 explains why a scalar "band noise ≤ reference" gate is invalid. Two
replacements, both required:

1. **Like-for-like stroke width.** The reference pink stroke is **134 px** tall
   (`reference-pink.png`, 681×134). Compare px-denominated metrics only at a
   matching stroke height. In 009's harness that was `sheet 512 / sizePx 168`
   (body 133.74 px). At 1024² the stroke is 303 px — 2.27× larger — and any
   px-band metric silently samples a different relative scale. This is how a
   failed gate came to read as a pass.

2. **Along/across anisotropy of the ink band field** — mean normalized
   autocorrelation at lags 1..8 along the stroke versus across it, computed on
   the ink-masked band field. Targets from the two references, which agree with
   each other:

   | | paperFrac | ink luma band | ink chroma band | acAlong | acAcross |
   |---|---:|---:|---:|---:|---:|
   | reference pink | 0.08 | 16.55 | 20.96 | 0.882 | −0.127 |
   | reference blue | 0.03 | 21.00 | 9.17 | 0.818 | −0.156 |
   | 009 candidate | 0.09 | 7.20 | 8.59 | 0.548 | **0.003** |

   The **negative** across-correlation is the periodic strand signature. A
   candidate that reaches negative acAcross with a high acAlong has strand
   structure; one that stays near zero has grain, however good its std looks.

`probe/measure-band.mjs` is carried over from 009 and implements this. Its
`hp3Std` reads 17.66 on `reference-pink.png` against the dossier's 17.73, so its
definitions match the ones 009s used. Run it on the reference **and** on every
candidate render — one definition, two inputs, like-for-like by construction.

## Carry over from 009 — do not re-derive

- **The accepted G0 set** (`009/VERDICT.md` §7): linear heights; the G0
  pixel-arc taper (visual G0 accepted, speed criterion **waived, not passed**);
  fusion r3 (additive heights, parallel separate→touch→fuse, 30° cross, no 90°
  chunk cross); correlated cluster placement (mechanism accepted, the straight
  patch rejected as a *look*); the reference light (sheen removed, az 130.1° /
  el 39.2°, no clipping); the stroke-anchored tip (shipped).
  **An accepted G0 law/scene is never replaced without the artist's approval.**
- **The fixture protocol** (`009/VERDICT.md` §9): one criterion per fixture, one
  minimal scene, one headless process, one binary gate; a failed gate stops the
  chain. 256² for mechanisms, 512²/1024² for look and scale. 1:1 crops and 2×
  nearest details, reference beside, no downscaled comparison sheets. Every run
  echoes its effective config; the sheet builder aborts on a signature/config
  mismatch. Scratch to `/tmp/agent-runs/<round>/`; `results/` is the artist's
  review surface and receives only chosen final renders.
- **The neutral identity digests** — flag off must stay byte-identical:
  acrylic `1379f37c / 5572b9d4 / f3726c85 / f015702d`,
  watercolor `acd8c77f / 00c17168 / 9fc6aa60 / 7f317f48`.
  Re-run the neutral gate after every edit.
- **The rejected laws and dead ends** (`009/VERDICT.md` §8) — ten of them,
  including the 008 tip-advected field, replay-time strips/K-strokes, instanced
  quads, a per-strand table alone, native-bristle narrow profiles as a shortcut,
  and scaling cover/coverage by a fibre factor. Read §8 before proposing
  anything; several of these look attractive from scratch.
- **The Fibers trellis default**: strand mode runs with lanes **off**
  (`--line 0 --cell 0`). Turning them on halves the film (K0 5.196 → 9.372) and
  produced the "pale plate" and the colour mottling that cost 009 a whole round.
- **The harness trap** (009 §18.5): a zsh loop expanding a flag string unquoted
  (`node run.mjs $COMMON $flags`) passes it as ONE argv token, so `--gate` is
  never seen and the run silently falls back to `gate=neutral`. Every arm of the
  first Step 0 attempt was a neutral render wearing the arm's name. Use `${=VAR}`
  or an array, and **assert the echoed gate on every arm**.

## Hard constraints

- Identity: flag off → every existing stroke and the untextured/watercolor paths
  are byte-identical. The neutral digests above are the standing gate.
- Determinism: the layout is a pure function of the recorded set; no new RNG
  draws from the stroke stream; re-bake/replay byte-identical. Scale seeds into
  `hash21`'s integer cell — a 0..1 seed is invisible (`0.37` and `0.73` gave
  identical bytes).
- Replay: a saved project's stroke replays pixel-identically; the marker rides
  the record; a tampered marker is refused; absent stays absent (no residue key).
- Parity: live stroke and committed stroke (stroke-layer merge) show the same
  structure. Existing parity checks: `scaleDark ~0.966`, `reliefScale ~0.9245`.
- No cover/coverage scaling by fibre factors — film only (the 2026-11-28
  transparency bug).
- Watercolor untouched.
- The final extracted law must pass byte-identity on the **RAW relief digest**,
  not only the 8-bit height map and the white render. 009's G0 fixture carries a
  known sub-visual LSB debt accepted for the fixture only; a shipped law does not
  get that exemption.
- No push, no shipped integration during the spike.
- The dev server is never started by the agent; probes run headless. Tests use
  `vitest run`, never watch mode.

## Acceptance

The artist's **visual pick** against the reference is the acceptance gate. A
numeric gate is necessary, not sufficient. A fixture that "looks horrible" fails
regardless of its numbers. A speed or intensity criterion needs a **natural
band**, not only monotonicity — the extreme arms of 009's speed taper passed
every number and were rejected on sight.

Do not claim done before the artist's live pick. "Automated-ready" is the correct
status until then.

## How to run

```bash
# copy the tree, then patch the copy — never the main tree
cp -R packages/efx-watercolor/src .planning/spikes/010-stroke-space-carrier/workbench/src

# neutral identity gate (must stay byte-identical after every edit)
node probe/run.mjs --gate neutral

# the like-for-like measurement, reference beside candidate
node probe/measure-band.mjs \
  reference/reference-pink.png reference/reference-blue.png \
  /tmp/agent-runs/<round>/<arm>/*-candidate-white.png
```

`probe/run.mjs`, `probe/probe.ts`, `probe/index.html` and `probe/make-sheet.mjs`
are to be carried over from 009 and adapted; `probe/probe.bundle.js` is an
esbuild artifact — regenerate it, never commit it.

## Decisions (artist, 2026-12-04)

Both forks are closed. They are binding for this spike.

### 1. Architecture — incremental live preview, staged

A stroke-end-only raster is **not the target**: the live feel is the product,
and a stroke-end pop is not acceptable. The work is staged so the look is proven
before the live carrier is built.

**Stage 1 — look proof (do this first).** Build the one-shot stroke-space
raster at like-for-like stroke width (512² and 1024²). Gate the look on:

- `acAlong` / `acAcross` against the references (targets in the gate section);
- **31 strands** at the reference's ~4.3 px pitch;
- the **four properties** real, not faked by draw order — per-strand load with
  dropout, frayed staggered entry/exit, union merge in stroke space,
  strand-level sheen.

**The artist's visual pick is the acceptance. Do not start Stage 2 before it
passes.**

**Stage 2 — live carrier (only after Stage 1 passes).** Make the *same* lattice
incremental, and measure live↔committed parity, replay determinism and per-dab
cost. If the cost fails, fall back to a hybrid — low-res live preview plus a
full-res commit bake — but **never two different lattice laws**. The live
preview and the committed stroke must be the same law at different resolutions,
or parity is a fiction.

### 2. Depletion — the existing carrier drying model

Start from the **existing carrier drying model**: the load/pickup/pigment rows
are the state source, and they already deplete. Gate the along-arc profile
against the reference at **`load 50 / dry 50`** — the accepted fixture scene's
depletion, not `dry 0 / load 100 / pickup 100`, which makes a constant band by
construction (009 §11 cause 1).

The gate is a **depletion tail with per-strand dropout**, not a uniform thinning.

Add a logarithmic/accumulative shaping law **only if the measured profile misses
requirement 7**. Do not invent a parallel per-strand state table — the carrier
rows are the state.

### Harness

Carry over from 009: the accepted G0 set, the fixture protocol, the neutral
identity digests and `probe/measure-band.mjs`.

## Stage 1 implementation design (2026-12-04)

Base verified: the workbench is 009's copy (dev `328d97878` plus flag-gated
probe additions). The neutral gate is byte-identical on both mediums — acrylic
`1379f37c / 5572b9d4 / f3726c85 / f015702d`, watercolor
`acd8c77f / 00c17168 / 9fc6aa60 / 7f317f48`, baseline == candidate.

### Constraint: there is no mesh path

`workbench/src/playground/gl.ts` exposes exactly one geometry path — a single VBO
with a 2-float attribute at location 0, drawn as one full-screen triangle
(`gl.drawArrays(gl.TRIANGLES, 0, 3)`). There are no arbitrary vertex attributes,
no index buffers and no `drawElements`. **A ribbon mesh is therefore not
available without extending the GL wrapper.**

This shapes both stages. The one-shot raster must be a **full-screen pass that
derives each pixel's stroke-space coordinate itself**, rather than a ribbon mesh
that interpolates `(s, across)` from vertices.

### The raster

1. **Centerline texture** — accumulate the stroke's points as
   `(x, y, arcPx, tangentAngle)` while `trace()` walks the stroke, upload as a
   float texture (one row, one texel per point).
2. **Per pixel**, loop the centerline texels, keep the nearest point, and derive
   the dab-invariant arc and the signed across from that point's tangent:
   `s = arcPx`, `d = dot(pixel − point, normal)`. This is the stroke's own
   frame — the same anchored frame the shipped tip already uses, now applied to
   the lattice and not only to the tip.
3. **Evaluate the lattice once** at `(s, d)` and write coverage / pigment /
   height in a single pass. One evaluation per pixel means the lattice can no
   longer be re-landed per dab, which is the weld's root (009r).

Scissor the pass to the stroke's bbox. Cost is `O(pixels × centerline points)`
— fine for a one-shot proof, and the number to watch in Stage 2.

Known limitation of this form: a **self-overlapping** stroke resolves each pixel
to its nearest centerline point, so the second pass over the same paper does not
accumulate. The pink wavy scene does not self-intersect, so Stage 1 is
unaffected — but this must be solved before the law ships (a ribbon mesh, or an
explicit multi-hit loop, both fix it).

### State source (decision 2)

The lattice reads the **existing carrier rows** — no parallel table:

| sampler | contents |
|---|---|
| `uState` | `(load, across, seed, valueJitter)` |
| `uShape` | `(radiusScale, touchReach, loadRate, spare)` |
| `uPaintA` | carried absorbance coefficients 0..3 |
| `uPaintB` | carried absorbance coefficients 4..6 + carried alpha |

`bristleTex(t, idx)` is `texelFetch(t, ivec2(0, clamp(idx, 0, 255)), 0)`.

Depletion therefore comes from the carrier's own drying model (`loadRate`,
pickup, refill), which already runs per bristle. Gate the along-arc profile at
**`load 50 / dry 50`** — not `dry 0 / load 100 / pickup 100`, which makes a
constant band by construction (009 §11 cause 1).

### Stage 1 lattice

Start from the simplest thing that could work: **one strand per carrier row** at
the reference's pitch (`setProbeBristleSpacingPx` ≈ 4.3, or
`setProbeBristleCount(31)` for a 134 px stroke), evaluated in stroke space.
009r proved this welds in the *dab* frame; stroke space is exactly the
hypothesis under test, so do not add a clump model, a wander law or a merge
union until the plain version has been measured and looked at.

Gates, in order — stop at the first failure:

1. `acAcross` goes **negative** (the periodic strand signature) and `acAlong`
   approaches the reference's 0.88.
2. **31 strands** at ~4.3 px on a 134 px stroke, like-for-like.
3. The four properties are real: per-strand load with dropout, frayed staggered
   entry/exit, union merge, strand-level sheen.
4. The artist's visual pick. **Do not start Stage 2 before it passes.**

### Stage 2 note

Without a mesh path, "incremental" means re-running the full-screen pass over a
growing centerline, scissored to the newly covered region — the same lattice law
at a different cost profile. That is compatible with the hybrid fallback
(low-res live preview + full-res commit bake) and with "never two different
lattice laws", but the per-frame cost of the centerline search is the number
that decides whether the hybrid is needed.

## Risk list

Recorded, **not** solved in Stage 1. Both are consequences of the full-screen
nearest-centerline raster that the `gl.ts` constraint forces.

**(a) Stage 2's per-frame centerline search decides the hybrid fallback.**
Without a mesh path, "incremental" means re-running the full-screen pass over a
growing centerline, scissored to the newly covered region. Cost is
`O(pixels × centerline points)` per frame, and the centerline grows with the
stroke. This number — measured, not estimated — is what decides whether the
hybrid fallback (low-res live preview + full-res commit bake) is needed. Do not
pre-decide the fallback; measure the search first. The hybrid is acceptable
because it keeps ONE lattice law at two resolutions; two different laws is not.

**(b) Self-overlapping strokes resolve to the nearest centerline point and do not
accumulate.** A stroke that crosses itself deposits only its nearest pass over
any given pixel; the second pass does not add. The pink wavy look-proof scene
does not self-intersect, so Stage 1 is unaffected and this must not be solved
now. It **must** be solved before the law ships — a ribbon mesh or an explicit
multi-hit loop both fix it, and the choice interacts with (a).

## Rulings and feedback (artist, 2026-12-04)

Recorded after the first Stage 1 checkpoint. The gate failed all five criteria,
but that round was measured on a **153 px inked stroke against a 134 px
reference**, so none of its numbers are comparable — the like-for-like
requirement was not met, and the FAIL is not trustworthy in either direction.

### Ruling 1 — calibration before any tuning

Fix the like-for-like calibration **first**, then re-run the same five criteria.
Do not tune anything else until they are measured on a 134 px stroke.

- Target the reference's **134 px inked bbox** and **~4.3 px pitch**
  (31 strands). `halfWidthPx ≈ 63` is the starting point, not the answer.
- Echo **both the measured inked height and the effective pitch** in the run
  JSON, and verify them against `reference-pink.png`.
- For the final 1:1 comparison, match the reference's **~681 px stroke length**
  as well.
- **1024² is not comparable yet**: it paints only the first third of its 897 px
  arc (paint runs out near 300 px). Either fix full-arc coverage at the same
  visual density — depletion must be **brush-relative, not sheet-relative** — or
  mark 1024² **diagnostic only**. Until then **the gate is 512² like-for-like**.

### Ruling 2 — the arc history is compliant, with conditions

The `uHistPaintA / uHistPaintB / uHistState` arc history is accepted as
compliant with decision 2 (existing carrier rows as the state source), on five
conditions:

1. It is a **time-sliced copy of the same reservoir rows** — not a parallel
   per-strand table, and not a new load/pickup/pigment law.
2. The **8 px interval is deterministic and part of the recorded data**; replay
   must reproduce it **byte-identically**.
3. Its **memory and cost are measured and reported at 512² and 1024²**.
4. The Stage 2 cost is recorded: **the history must be maintained incrementally**.
5. **No further state storage without approval.**

### Artist feedback (recorded, not implemented)

- **The direction is promising.** The transition and the fibres read well, and
  the acAcross sign flip (+0.003 per-dab → −0.068 stroke space) confirms the
  stroke-space hypothesis **in direction, not in degree**.
- Missing relief/emboss, accumulation and a complete-brush look are **expected
  at this narrow Stage 1 scope** — they are the next checkpoints, not a
  rejection.
- **Fibre density must become adjustable, ideally pressure-controlled.**
  Recorded as a requirement candidate. The existing probe `--bristleCount` is
  the density hook; it must **not** be implemented as a control in the
  calibration run.
- **Measured window:** a strand profile below ~0.65 leaves too little ink to
  measure (the band tool returns null); above ~0.8 the strands re-weld. **Do not
  tune the profile in the calibration run.**

### After the calibration passes

Add the accepted G0 laws **one at a time**, each with the artist's visual pick:

1. **Relief / height** — the reference's separation is **shading, not open
   paper** (paperFrac 0.08 vs the candidate's 0.22).
2. **Accumulation / depletion** along the arc.
3. **Taper / merge** at the stroke ends.

No promotion to `results/` until the gate passes; crops stay in `/tmp`. No
commit, no push, no shipped integration.

### Ruling 3 — pitch and depletion (artist, 2026-12-04, after the calibration round)

**Standing calibration.** Sheet 512 / `sizePx 128` / `bristleCount 31` /
`bristleRMin 0.65` / `bristleRMax 0.80` / `--line 0 --cell 0 --warp 0`.
`halfWidthPx 63.2526`, measured inked height **134 px**, effective pitch
**4.0808 px**, `strokeArcPx 448.459`, `arcRows 56`, `arcStepPx 8`.

**Gate bookkeeping.** `strokeHeight` **PASS**. `acAcross / acAlong /
inkLumaBandStd / paperFrac` still **FAIL** on the calibrated stroke. The
calibration removed the comparability artifact; the remaining failures are
**structural**.

**Pitch — keep 31 strands at 4.08 px, stated.** The 31-lane count is the
structural match to the reference's full crop; the 5 % tighter pitch comes from
the wave excursion and tip overhang inside the bbox, not from a wrong lattice.
**Do not drop to 29 strands and do not change the accepted scene to chase
0.2 px.**

**Depletion — fix now, before relief/height.** The 287 px painted stroke against
a 681 px reference is not a like-for-like look, and the artist confirms there is
no accumulation. Make depletion **brush-relative** so the stroke paints its full
arc at any sheet size; **the run-out must not scale with the sheet**. This is a
bounded change to the carrier drying model, and doing it first avoids re-tuning
relief/height on a load profile that will change. The gate profile stays
**`load 50 / dry 50`**, and the result must be a **depletion tail with per-strand
dropout**, not a uniform thinning.

**Arc history — cost accepted.** 3.00 MiB fixed (identical at 512² and 1024²),
168 / 336 blits, replay byte-identical. **Add a wall-clock arm before the final
1:1** so the history cost is separable — it is allocated with raw `texStorage2D`
outside `g.target` and is therefore invisible to the probe's cost counters.

**Artist visual feedback (recorded, not implemented).**

- Still **no relief and no accumulation**. The candidate is a welded magenta
  slab with thin open-paper white streaks; the reference separates strands with
  **shaded valleys over a 99 %-inked mid-body**.
- Next visual checkpoint **after the depletion fix**: the accepted G0
  relief/height law (shaded valleys + reference light), **one change at a time**.
- Then the **density / merge** step to close `paperFrac` 0.23 vs 0.08.
- **Do not promote a render to `results/` until the artist's pick.**

No commit, no push, no shipped integration.

## Control-integrity incident (2026-12-04)

**What happened.** The relief agent (`a83bdfd55c34bc3d4`) was launched and its
tool result reported `[Request interrupted by user for tool use]`. It was
reported as never running. **It had in fact started.** It went on to revert the
depletion round in `Engine.ts` (13:16:03) and then write an **unapproved
stroke-space HEIGHT law** into `shaders.ts` (13:22:32) — a crest/valley tent in
pitch units that was never briefed as approved and never shown to the artist.
That edit also broke the build: a backtick inside a GLSL comment terminated the
template literal, so `probe.ts` no longer bundled.

**Recovery.** The writer was identified from the agent task records, confirmed
dead (`TaskStop`: no such task; no probe processes; workbench frozen), and the
workbench was not touched until the artist approved the diff. The edit was
scoped against the 13:16:35 bundle — the only pre-edit record — and found
confined to `STROKE_SPACE_GATHER`: 5 code lines plus an 18-line comment. It was
removed by hand, **restoring the authored source byte-identically** (211 lines
both sides, `identical: true`), including the two lines the edit had displaced:
`heightSum += ink;` and the in-loop `float spacingPx = spacing * hw;`.

The rejected material is preserved outside the workbench under
`/tmp/agent-runs/010-rejected-relief/`. It is **rejected — do not merge it.**

**The control that now exists.** `armSignature` gained two checks for
`gate=strokespace`: the exact **G0 relief set** (height / hsmooth / linear /
chunk / arctaper / tap = 1, specGain = 0, light = ref) and a **relief-presence
floor** (`relief.peak >= 0.05`; a flat film sits at ~0.001, the G0 set delivers
~0.2). The stroke-space branch also echoes the resolved arms as `config.g0` and
emits `signaturesOk`. A stroke-space run that is not the G0 relief round now
**fails the signature** instead of passing as one.

**Standing rule.** *After any kill or interrupt, verify that no writer remains
before any recovery or render.* A stopped agent is not proof that nothing is
still writing: check for live processes and re-read file mtimes, and do not
treat a tool result of "interrupted" as proof that the work never started.

## Stop condition — the G0 relief law cannot be ported (2026-12-04)

**Relief is PAUSED.** This is a measured result, not a tuning failure. No
workaround, no new shader.

### The finding

The accepted G0 relief law is a **per-dab accumulation law**:

```
relief += uAmount_dab * h_dab        (additive, per dab)
```

G0 carries *fusion r3 — additive heights, parallel separate→touch→fuse, no
clamp*. In stroke space a texel has exactly **one** arc and **one** row index,
and the raster writes `uAmount * h` **once**. There is no dab count at a texel,
so "height ∝ covering dabs" has no representation; a self-crossing stroke
collapses to its single nearest centerline point.

### The three verified checks

1. `uProbeHeightScale` appears **0 times** inside `STROKE_SPACE_GATHER` — the
   raster never applies `heightGain`.
2. The raster hard-codes the `inked` branch —
   `g.height = clamp(heightSum, 0.0, 1.0) * inked;` — with no
   `uProbeHeightSmooth`, so the accepted hsmooth semantics are absent.
3. `probeStrokeDeposit` is declared once (`Engine.ts:1097`), its `.relief` is
   **overwritten per dab** (`Engine.ts:4157`) and never reset, and the raster
   consumes that single value (`Engine.ts:5364`). `uAmount` for the whole
   stroke is therefore the **last dab's** `reliefAmount`.

### What ports — shape only

- the `heightGain` scale;
- the `* 0.4` chunk normaliser;
- `max(shape.w, 0.0)` — `uShape` is already fetched by the raster;
- hsmooth's removal of the `inked` gate;
- the chunk-aware nearest scan — `state.y` is stroke-invariant, so it is
  readable at any arc row.

The reference light (**az 130.1° / el 39.2°**), `specGain 0` and `tap` are
**display-side** and already apply to whatever lands in `uRelief`.

### What does not port

- **the accumulation law** — one sample per texel, no dab count;
- **the magnitude** — no carrier row carries a per-arc amount. `uHistState.x` is
  the per-bristle carrier charge, not the dab's `amount`. At `dry 50 / load 50`
  the carrier is empty by stroke end, so the last dab's reservoir sits at its
  floor — which is mechanically why `relief.peak` reads **0.0013** instead of
  the G0 set's ~0.2.

### Consequence

The reference's separation is **shading over a 99 %-inked mid-body**. The
stroke-space raster cannot produce that shading without a **per-arc thickness
amount in the carrier**. The raster has a shape and no scale.

### Status and the one remaining path

Relief is **paused**. The carrier question stays open, but it is no longer a
spike step — it is an **architecture decision**: a per-arc thickness amount in
the carrier means **new state storage**, subject to the standing rule that no
further state storage is added without approval. Scope it only on a separate
approval, as a one-page design with no code: where the per-arc quantity lives,
how it survives replay and self-overlap, and what it costs in storage and time.

No commit, no push. The rejected 13:22 material and the writer incident stay on
record.

## Closure (2026-12-04)

**Verdict: CLOSED ✗ — the one-shot stroke-space lattice + G0 relief port is
rejected. Relief is paused. No shipped change.**

The stop condition above is the closure record. The accepted G0 relief law is a
per-dab accumulation law; the one-shot raster writes each texel once from a
single nearest centerline point, so "height ∝ covering dabs" has no
representation there, and no amount can give it one
(`CARRIER-THICKNESS-DESIGN.md` §8). The per-arc thickness amount design was not
approved. The carrier question stays open as an **architecture decision**, not
a spike step.

### Not a 010 result — the grain engine, handed to spike 011

This folder also holds a **different law**, produced after the stop condition:
`GRAIN-ENGINE-README.md`, `GRAIN-ENGINE-PROOF.md` and `prototype.html` (the
stale 16:55 copy) describe a **forward arc→pixel grain sweep** with its own
grain/hair model and its own relief law (S1). It is **not** a result of spike
010 and does not answer 010's question.

The forward grain sweep is handed to **spike 011 (`grain-engine`)**.
`.planning/spikes/011-grain-engine/` is now the single canonical home of the
prototype — the current 67,701-byte working copy from `SPECS/`, the current
parameter set and the accepted checkpoints. The GRAIN-ENGINE files in this
folder are frozen historical records — do not edit them; edit the 011 copies.

## Limitations

Stage 1 never completed; the spike closed on the stop condition above. Nothing
here is a result of spike 010. The 009 workbench base was accepted only because
its neutral gate is byte-identical to dev and its probe additions are
flag-gated — the **patch against dev is the record**, not the workbench copy,
which goes stale the moment the main tree moves.
