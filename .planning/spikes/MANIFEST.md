# Spike Manifest

## Ideas

### opaque-acrylic-coverage
Can the current `efx-watercolor` engine deliver opaque acrylic coverage **without** the Body erase/punch machinery? The shipped rev-4 law erases the underlayer along the brush footprint (settled `fixed`, wet `preInk`, and the app's cached base) and then deposits watercolor. This idea tests the alternative model: a per-dab **coverage** term composited source-over inside the pigment layer, so the underlayer is hidden by the new paint's opacity rather than punched away — no per-stroke base punch, no per-dab preview punch, no commit merge, no full-document `preInk` snapshot.

**Requirements:**

- The spike runs in a throwaway workspace (`.planning/spikes/001-coverage-composite/`); the main tree's paint/cache path is never modified.
- The approved rev-4 cover law is not redesigned in the main tree; the spike bypasses it in a copied engine.
- Reuse the existing probe/vitest harness (`node probe/run.mjs`, `npx vitest run`); never watch mode; never start the dev server.
- Measurable success criteria at 1080×1080:
  1. White 240 over saturated blue at Body 100 / 60 / 30: at 100 the underlayer disappears; at 60 it is partly visible; NO value produces paper-white.
  2. Red over blue, 50 rapid strokes: no drift toward black; hue within a stated tolerance.
  3. 50 rapid strokes: no per-stroke full-canvas punch/merge; report p95 stroke latency and memory against the current build.
- Deliverable is a verdict with numbers and go/no-go — no phase plan, no quick plan, no commits to main, no push.
- Prior context is read, not re-litigated: `.planning/debug/rev4-cover-erase-lost-paint.md` and `.planning/quick/261117-tq7-.../261117-tq7-SUMMARY.md`.

### acrylic-bristle-deposit

Can the reference brush's per-bristle carrier and 5-nearest deposit be ported
into the real `efx-watercolor` engine without breaking Studio's replay model or
its budget — and what state/cost does wetness add? The contract is
`SPECS/v2.2.0-medium-engine/better-acrylic.md` plus the reverse-engineered
notes at `/Users/lmarques/Dev/craft-brushes/notes/brush-blending.md`; every
formula a follow-up plan cites must carry its notes section, and the
non-portable parts (the dual f16 buffers, the GPU compute passes) must be named
explicitly.

**Requirements:**

- The spike runs in a throwaway workbench (`.planning/spikes/002-acrylic-bristle-deposit/`); no production file changes.
- Reuse the real engine through `createAquarelleEngineAdapter` and the `probe/medium-engine` harness idiom; never the dev server.
- Return go/no-go per leg with measurements, not prose:
  1. deterministic replay — same script twice ⇒ byte-identical; if not, what state must enter the record;
  2. cost — the 5-nearest gather + per-bristle loop at 1080² and 2K, citing the 64-14/64-15 numbers;
  3. wetness — a last-touch signal from existing coverage, or a new channel with measured sheet memory + undo snapshot + frame-cache bytes.
- Every claimed formula quotes the notes' section number (§2, §3.1–§3.5, §4.1–§4.5, §5.1–§5.6, §6, §8, §9).
- State explicitly what is not portable (compute passes, dual f16 buffers, RGB smear, smudge/wipe/resample).
- Deliverable is a README with per-leg verdicts, the Studio touch points, and a proposed 64-21…64-24 slicing adjusted to what was measured.
- No commits to main and no push.

**Requirements (spike 003):**

- Keep the first-dab travel anchor (`c0ab29b2c`): the first dab's travel is 0, never the page-corner distance. Measured: that one term alone seeds 75 % of the crossed band's colour into the carried reservoir, because the core's per-dab pickup is ~0.5 % and its taps sample the stroke's own film.
- Diagnose pickup regressions by reading the carrier's per-dab terms on the real engine (`carrierPass` prototype tap + `readBristles()`), not from the final hue metric alone.

### gravity-paint-drips

Can the Studio paint engine make acrylic paint **run downward under gravity**
as small droplets — a dripping/bleeding medium the artist can dial in — without
breaking the replay model? The ask (2026-11-23): a parametrable gravity
coulure, "des petites gouttes qui coulent", on top of the shipped acrylic
deposit.

**Requirements:**

- The effect is a **gravity-driven run of discrete droplets**, not a uniform
  bleed: paint must leave the mark and travel down the sheet.
- Parametrable, four controls the artist names: **gravity strength**,
  **drip rate / frequency**, **droplet size**, and a **trigger threshold**
  (how much paint/water before a drop detaches).
- Deterministic and re-bake-parity safe: live and bake must agree, params ride
  the per-stroke recorded bag, and a key revisit never re-runs a drip
  (KEY = CACHE).
- The spike runs in a throwaway workbench (`.planning/spikes/004-…`); no
  production file changes.
- Reuse the real engine through `createAquarelleEngineAdapter` and the
  headless-Chrome harness idiom; never the dev server.
- Deliverables are verdicts with numbers, not prose: neutrality at 0, run
  direction/length vs parameter, droplet count/size, deterministic replay,
  and the bake/cache cost.

**Requirements (spike 005):**

- Compare the field tongue (spike 004) with a discrete bead model on the same
  cross scene: a droplet must leave the mark and run **ahead of** the tongue.
- The four controls must move measured geometry: gravity reach, drop count,
  drop size, and the threshold that gates a drop.
- No new render target and no new shader if the shipped splat + wet mask can
  carry the model; the bead deposit must obey the source-over dab law.
- Determinism and neutrality first: replay byte-identical, gravity 0 and a
  dry sheet byte-identical to HEAD.

**Status (2026-11-23): PARKED — not implemented.** Spike 004 validated the
field transport (PARTIAL: it cannot bead); spike 005 validated a discrete
bead model (spawn from the wet mask, beaded trail, terminal dot) but the
artist judged the drop trails insufficiently realistic and will not implement
the feature for now. Do not reopen by tuning these knobs: a genuinely new
realism model (real surface tension / free-falling mass) and the artist's go
are required.

### stroke-layer-transparency

Can Edge transparency (a genuine translucent fade toward a Gouache stroke's edge) be
built by compositing each stroke **as its own layer** over the sheet — instead of as a
per-dab parameter — and merged once at stroke end? Six parameter laws failed in quick
`261124-ujb` (reverted in `5e6e7a37a`) because the engine paints one sheet per visit and
every dab REPLACES what is beneath it, so a lateral opacity can only become a pale film
that erases the underlayer, or inert holes. The architecture under test is
`SPECS/v2.2.0-medium-engine/DESIGN-stroke-layer-transparency.md`: per-stroke layer (ink
A/B + cover + a per-texel lateral field), one composite at stroke end. The sheet can only
store 7 absorbance coefficients + one scattering scalar, so the real question is whether
the composite survives that encoding.

**Requirements:**

- The composite law is the **area mix of the display band values**,
  `band_out,i = A_eff·band_L,i + (1−A_eff)·band_S,i`, evaluated with the display's own
  branch (Kubelka-Munk above `SCATTER_EPSILON`, legacy `exp(-k)` below) — never the
  DESIGN §3.3 `exp`/`ln` transmittance round-trip, which fails its own 50 % test by
  29/255 on Gouache and is not a proportional mix for 60 % of bands.
- The merge lands in the sheet via a **bounded per-texel Kubelka-Munk fit** over
  (7 coefficients + S), seeded from the dominant input. The 7×16 pseudo-inverse misses
  the core by 5/255 and leaves the between-interval on ~4 % of bands.
- The lateral alpha is **gated by the layer's own coverage**: `A_eff = A·cover_L`. Bare
  `A` washes the under-stroke by up to 157/255 — the pale band, reintroduced.
- "50 % darkness" acceptance checks are made in **linear light**; the sRGB darkness
  metric is companded and does not halve under a linear 50 % mix.
- The probe runs in `.planning/spikes/006-stroke-layer-transparency/`; the shipped
  engine is never modified; dev server never started; measures land in `results/`.

**Status (2026-11-25): Q1 GO (conditional); Q2 NO; Q3 GO on residual + memory, NO-GO on
the frame budget; Q3b FAIL; Q3c FAIL by 0.6–1.8 ms (accepted — encoder frozen); Q4 PASS on
the four workbench bars (the lifecycle rows are the quick's gate).** The law and encoder
reach ≤1/255 with the core exact. Q2: the shipped committed-base merge multiplies rather than mixes — the layer is
required. Q3: the GLSL LM merge costs ~40–50 ms per stroke rect at 2K and 4K is
unallocatable (the engine clamps to 2048²). Q3b reframed the gate to the serialized path:
a single merge draw after an idle GPU is **36 ms median** (size ladder proves fragment
work, not a per-draw floor), so an immediate next stroke waits **36–44 ms** (bar 20 ms)
while a 50 ms pause waits nothing; painting is unaffected (+0.4 ms display) and the
in-place merge into the engine's existing `ink`/`cover` doubles costs **+80 MiB** of 160.
Neither sanctioned variant closes it — half resolution (11.9 ms) destroys the band
(max 216/255), the rank-one Jacobian is exact but barely faster (36.0 → 33.2 ms). **Q3c
(the reduced-band-set fit) then moved the frontier to ~21 ms and failed by 0.6–1.8 ms:**
fitting the 8 D-optimal bands (chosen by weighted `log det` over the sensitivity Gram) and
re-rendering through all 16 meets the residual bar exactly — max 2/255, p95 1, 0 texels
over of 1,454,826 — at 4 iterations + rank-one + a `mix(base, layer, aEff)` seed, for
20.6–21.0 ms felt (bar 20; interleaved A/B 21.8 vs 19.8 without the seed mix). The brief's
2-iteration combination is 9.4–9.7 ms but max 13. Each LM iteration costs ~5.5 ms over the
stroke rect; the bar needs four. The seed mix also kills Q3b's 62 outliers (max 3 → 1 at 16
bands). **Q4 (parity) then passed every bar the workbench can hold** — live vs merged max
2/255 (p95 1, **0 over of 8,728,956**) at amount 100 and falloff 0/50/100 over paper and
over a same-visit stroke; the capture round trip of a merged sheet is **byte-identical**;
the frozen `ink = fit − fixed` write-back costs ≤1/255; the merge is bit-identical across
draws and across two processes (`36a3f71d` for the visit). The artist accepted the ~21 ms
cost, so the **encoder is frozen**: 8 compiled bands `[1,3,5,7,9,10,11,13]`, rank-one
Jacobian, 4 LM iterations, `mix(base, layer, aEff)` seed, in-place `fit − fixed`. The
engine lifecycle (pointer + scripted stroke-end, bake replay) is the implementation
quick's five explicit gates (§D.5 of the findings).

### acrylic-fiber-relief

The artist wants the Fibers section's drawn bristle lanes to be **sculpted impasto grooves**
— the competitor's look where every drawn bristle thread carries its own highlight/shadow —
rather than a colour-only modulation. The relief deposit (`uAmount · gather.coverage`) and
the film's fiber lane are two independent fields today. The idea tests whether coupling them
(the relief thickness multiplied by the same `fiberLane` the film uses) produces the look,
which Fiber arms may feed relief, whether the coupling is automatic or needs its own control,
and what artifacts the 1–2 px lanes create under the 1-texel emboss tap.

**Requirements:**

- Never reintroduce a fiber factor on `cover`/`coverage` — the 2026-11-28 transparency bug
  stays dead; relief-only thickness scaling is the surface under test.
- No watercolor change and no second engine law; the emboss light stays the document
  `relief` field with its one-texel 5-tap central difference.
- Identity/parity: fibers 0 byte-identical, emboss 0 draws no relief, live vs committed
  stroke-layer relief parity, watercolor untouched, deterministic replay.
- The probe runs in a throwaway workbench copy; real `WatercolorEngine` in headless Chrome;
  seeded determinism; baseline vs candidate in the same harness; judge crops/digests, not a
  CPU shader twin. No dev server, no push.
- Two lights (DEFAULT 130/38/1 and raking ~15° elevation) and brush sizes 64 / 256 / 1024 px
  on both acrylic responses (`bristle-acrylic`, `bristle-impasto-hard`).
- Deliverable: `VERDICT.md` with the winning law as an exact shader diff, probe crops, the
  minimal-arm rule, the artifact risk list and proposed live UAT rows. No shipped change.
- Reference: the artist's 2026-11-30 competitor screenshot (blue/yellow + pink strokes) for a
  side-by-side recreation — supplied 2026-12-02 as `reference/brush-emboss.png`; measured and
  reproduced at its stroke scale in `results/`.

**Status (2026-12-02): CLOSED ✗ for the look; law correct and safe, visually inert.**
The grooves follow the drawn lane (lane-scale correlation −0.54; the factor falls from
0.62–0.69 on the dark side to 0.52–0.56 on the light lanes) and every identity/parity gate
passes, but the emboss's visible lit energy is 0.919× the shipped law, the mean |shade| is
0.996×, and the ×8 display difference is near-black. The relief field already carries the
maximum per-bristle contrast from the thresholded coverage; a factor ≤ 1 can only
redistribute it. Turning Fibers on already costs the emboss 20–34 % of its visible energy (texel energy ×0.80, mean |shade| ×0.66).
Minimal arm: **line only** (cells/value only thin further). The decoupled contrast arm
restores amplitude (peak 0.0519 vs 0.0476) but not visible energy (0.338 vs 0.336).

**Reference update (2026-12-02, after the first verdict).** The artist's 2026-11-30
screenshot (`reference/brush-emboss.png`, measured by `probe/measure-reference.mjs` →
`results/reference.json`) is a different brush model: a deep-blue stroke with ~13 glossy
ribbons across 161 px (pitch ≈ 12 px, luma p5/p50/p95 31/69/252 — a 221/255 near-white
specular range) and a magenta stroke (681×134, luma 93/144/253). At the reference's own
stroke scale the engine paints 1.1 px lanes with an emboss p95 of ≈9/255 — a 6–10× thread
scale gap and a ~20× highlight-contrast gap, with the sheen gated off (0.05/0.35 vs the
delivered 0.005–0.09). The coupling cannot close either gap. Revised priority from
`VERDICT.md` §7: **(1) a coarser clump model** (few wide threads feeding both the film and
the relief), **(2) the sheen depth gate**, **(3) a real Fiber relief depth**; then the
emboss tap scale, a relief-only coarser lattice, or a higher Emboss UI band. The
side-by-side is `results/contact-sheet.html` / `results/refscene-{baseline,candidate}.png`.

**Moiré isolation (2026-12-02, artist-observed).** The wavy lanes in the pink stroke are the
shipped `fiberWarp` displacement warping the 1–2 px lattice, not the coupling: film
along-stroke energy is 3.33 at warp 85, 2.07 at warp 0 (same fibers), 1.74 at warp 0 +
cells 0, and 2.58 with no fibers (paper). The `Fiber warp` row already exposes the control
(0 removes the moiré); the shipped acrylic default is 85. Crops
`results/moire-{A,B,C,D}-strokes.png`; the coupling inherits the wavy lanes via `g.nearest`
but does not create the artifact.

**Artist-directed follow-ups (2026-12-02).** Four probes, all probe-only (`VERDICT.md` §7a,
contact-sheet §6):

- **Amplified emboss** (E20 4× and E100 20× the ceiling): the emboss is plainly visible, but
  the structure is the paper/bristle mottle; the coupled build is dimmer at every level
  (0.69× at E20, 0.63× at E100). No hidden thread groove; the coupling stays off.
- **Displacement feature size** (the artist's hypothesis): scaling the fBm lookup to
  ×0.5/×0.25/×0.125 (larger features, same amplitude) drops the along-stroke film energy
  3.33 → 3.21 → 2.90 → 2.62 and raises the across contrast 6.95 → 8.16 → 8.66; sign-flip is
  flat at ≈0.24. Visually the zigzag moiré becomes long, gentle lanes. Cheapest lever: one
  frequency constant (`BRISTLE_DISPLACE_CELLS_X/Y`) or a new size control, no new pass.
- **Curvature**: the fiber lanes are evaluated in the brush frame, so they follow a curved
  path by construction — proven on a fully loaded parabola (warp 0 clean, warp 85 ripples).
  The reference's curvature behavior is already present; thread width and gloss are the gap.
- **Relief smoothing** (the "smoke/cloud" ask): a 9-tap box blur of the deposit coverage at
  2/4/8 document px turns the 1-texel mottle into cloud-like height and preserves the mean
  thickness, but halves the emboss gradient (lit energy 0.56× at E20, 0.44× at E100). Needs
  an amplitude compensation and a cheaper separate-pass implementation; radii should become
  brush-relative.

**Reference-matched look test (2026-12-02, artist-directed).** A wide, fully loaded magenta
stroke with a centerline wave, painted at 512²/84 px with the probe's broad-sine displacement
and an exposed sheen gate/gain/gloss (`results/look.json`, contact-sheet §7). The film's
along-stroke energy is 5.62 with the shipped perlin, 3.19 with no displacement, 4.62 with a
long gentle sine (3.5 halfwidths, amplitude 0.25, line arm only) and 7.64 with a short/strong
sine (2.0, 0.5) plus cell 30 — the cell arm's 6-px along pattern re-times under displacement
and returns a chevron moiré. Rule: **long (≥3 halfwidths), gentle (≤0.25), line only — or no
displacement**; the path's own wave carries the ribbon flow. The sheen tops out at a 46/255
lit delta (E20, gate 0.02/0.12, gain ×6, gloss 4) against the reference's 253 luma; its
near-white is partly thin paper valleys (7.3 % of the core ≥240) and its ribbons are 10–12 px
against the engine's 2.3 px lanes. The width and valleys are the wide-clump model's job, not
another fine-lane modulation. The sine gather is selected at source build time (`warpMode=1`
pages only), so the default pages stay byte-identical (`e5ed3557` / `5f0ad053` / `1b269174`).

**Artist closure (2026-12-02).** After the reference-matched tests the artist confirmed the reference is REAL FIBRE PAINT — one brush per fibre, each with its own deposit, start/end falloff and no background behind it — not an emboss texture on a single stroke. Every field-based law was rejected on sight (noise/moiré, corduroy, separate strands/pasta, soft wash). The emboss is a symptom, not the model: the missing piece is a bristle-strand deposition engine (Rebelle-style particle strands, Krita bristle trails, Gustav bristle strips, per the 2026-12-02 web research). **Spike 007 is CLOSED**; the follow-up is proposed as spike 008 (bristle-strand engine). The reference image is preserved at `007-emboss-fiber-lanes/reference/brush-emboss.png`; generated probe images were removed.

**Spike 008 — tip-fibre-field (2026-12-03).** The cheap field version of the strand idea:
an imported/custom tip is currently sampled in DAB space, so a stipple re-prints at every
dab (the artist's bead-chain look). Hypothesis: sample the tip's along axis at the pixel's
STROKE ARC LENGTH (`uAlongPx − q.y·uHalfWidthPx`, dab-invariant) and a static dot stretches
into a thread. The authoritative tip is the real generated mask `tip-random-dots.mask`
(512² R8, sha256 `501d89cf…`, Studio twin `a4b8a1c8…`), not a screenshot derivation.
Requirements: the bead period must disappear; lanes must grow with L (the real thread
regime is L = 100…300; L ≤ 32 is the rejected dash regime); a per-stroke seeded across-warp
must make coherent waves (ruler lanes and per-lane noise both rejected); duty is MEASURED,
never compensated by a coverage/fiber multiplier; every mode-off / untextured / watercolor /
non-bristle path stays byte-identical. **Status (2026-12-03): CLOSED — INVALIDATED for the
fibre look; two findings.** (A) NEGATIVE: the tip-advection field cannot reach the reference
— at the reference duty the tip paints sparse uniform noodles (painted 0.255, paper 0.622,
median gap 30 px vs the reference's 2 px); a denser tip saturates into a flat band in Studio
(artist); the lanes are uniform, non-merging and matte (one dot = one lane, no per-strand
load/taper/merge/sheen); the size ladder collapses at 1024 px (threads become 30–40 px
ribbons; relief peak 0.224 → 0.024). The field is structurally wrong for real fibre paint;
no tip parameterisation changes the family. (B) POSITIVE, the spike's one delivered result,
handed to a quick: **stroke-anchored tip sampling removes the dab-period repetition** — the
shipped dab-space `tipMask` reprints the tip at every dab (baseline bead lag 47 px, r 0.865),
while sampling the along axis at the dab-invariant arc length
(`alongPx = uAlongPx − q.y·uHalfWidthPx`, `suv.y = alongPx/(2·hw) + per-stroke phase`) shows
no bead period at any L; the sign matters (the shipped fiber laws use `+`, which is
`2·dab − arc` and stays fragmented at 5 px runs); the phase is per-stroke from the
bristle-set seed; identity 4/4 byte-identical. Scope: across stays in the dab frame; no L
compression in the quick; rotation/aspect semantics by UAT; bristle gather only. The
bristle-strand engine is DEFERRED — the artist explores the hairs separately (proposed 009).
The 007 reference image and the evidence JSONs are preserved; no further images generated.
See `008-tip-fibre-field/VERDICT.md` (Finding A / Finding B / Quick handoff).

### bristle-strand-engine

Can the acrylic Medium be driven by real per-strand deposits instead of a
field/lane approximation? Spike 007 measured the artist's reference as real
fibre paint (separate wide ribbons, 12.4 px pitch, 221/255 highlight range)
and rejected every field law; spike 008 invalidated the tip-advection field
(no per-strand load/taper/merge/sheen; density = the tip's white duty; the
size ladder collapses at 1024 px). This idea tests the strand model: each
bristle/clump is a continuous fibre with its own identity, paint load,
start/end taper, merge/ordering and its own sheen, laid along the stroke's
arc length. The one transferable 008 law — stroke-anchored arc length — is
reused as the along coordinate; the tip-field sampling is NOT revived.

**Requirements:**

- The spike runs in a throwaway workbench under
  `.planning/spikes/009-bristle-strand-engine/`; the main tree's paint path
  is never modified. Real `WatercolorEngine` in headless Chrome, seeded
  determinism, baseline vs candidate in the same harness, crops/digests — no
  CPU shader twin, no dev server, no push.
- Never reintroduce a fiber factor on `cover`/`coverage` (the 2026-11-28
  transparency bug stays dead); no watercolor change.
- **009a gates (artist, 2026-12-03):** (1) an expressibility matrix for
  representations (a) replay-time strips, (b) arc-length field, (c)
  per-strand targets, (d) instanced quads — the exact mechanism for
  per-strand load, start/end taper, merge/split and strand-level highlight;
  flag any candidate that can only fake one; (b) wins only if all four are
  real. (2) Reference-matched renders for every candidate that passes
  identity/determinism, side-by-side baseline / 008 tip control / candidate /
  reference crop. (3) The shipped lane law and the 008 tip field as labelled
  controls, and why (b) is not a re-run of 008 (identity, density, scale,
  merge, sheen). (4) Carrier mapping: are the strand identities the existing
  per-bristle carriers (load/pickup/pigment) or a new layer; re-bake/replay
  determinism. (5) Cost/lifecycle per candidate: draws, target bytes,
  evaluated texels per dab at 256² and 1024²; incremental per dab vs
  stroke-end.
- **Review outcome (2026-12-03):** 009a approved as the representation; the
  artist directed 009b + 009d next (density + structured hairs + taper;
  additive strand sheen) with a reference side-by-side per round. Before
  009b, add a CONTROL-INTEGRITY gate: every run JSON echoes its effective
  config (module-load `tipmode`/`tipalong`/`tipwrap` and the applied strand
  config), every control asserts its known signature (008 tip: paper
  0.40–0.65 + sparse lanes; candidate: strand on; baseline: Fibers 70/30),
  and `probe/make-sheet.mjs` aborts the sheet on a mismatch (embedded
  signature + an independent re-evaluation; card captions name the arm and
  effective config). 009c (scale invariance) and 009e (identity/parity/cost)
  wait.
- Final deliverable: `VERDICT.md` with the winning representation/law as an
  exact patch against the base commit, reference-matched side-by-side, the
  four-property measurements, size ladder, cost table, artifact risk list,
  identity/parity results and proposed live UAT rows. No shipped change.
- **CLOSED 2026-12-04 (see `009-bristle-strand-engine/VERDICT.md` §18):** the
  per-dab gather ceiling is reached. Step 0's hypothesis is refuted — the
  per-mass `level`/`loadScale` is not the colour mosaic, and neither is the
  paper tooth, emboss, value jitter, grain or relief tap (every arm null within
  0.15). The scalar "band noise ≤ reference" gate is scale-invalid and is
  replaced by **like-for-like stroke width + along/across anisotropy**. The
  candidate film has zero across-stroke coherence (acAcross 0.003) where both
  references are periodic (pink −0.127, blue −0.156): its variance is isotropic
  grain, not strands. Continued as `stroke-space-carrier` (spike 010).

### stroke-space-carrier

Can the acrylic Medium reach the artist's reference by evaluating the fibre
lattice in the **stroke's anchored frame** and rasterizing it **once** over the
stroke's arc, instead of once per dab? Spike 009 closed with a measured ceiling:
the per-dab union re-lands the lattice at a slightly different document
coordinate in every overlapping dab, so ~100 overlapping dabs weld every gap
(009r), and the resulting film has **zero** across-stroke coherence where both
references are strongly periodic (009 §18). A per-dab parameter cannot reach
coherent strands; the carrier has to live in stroke space.

**Requirements:**

- The spike runs in a throwaway workbench under
  `.planning/spikes/010-stroke-space-carrier/`; the main tree's paint path is
  never modified. Real engine in headless Chrome, seeded determinism, baseline vs
  candidate in the same harness, crops/digests — no CPU shader twin, no dev
  server, no push.
- Evaluate the lattice in the stroke's anchored frame using the shipped
  dab-invariant arc coordinate (`alongPx = uAlongPx − q.y·uHalfWidthPx`; the
  **minus** form is the law — the plus form re-times every dab and fragments the
  lanes). **Across must move into the stroke frame too** — 009's anchored tip
  fixed `along` only, and that residual is the weld's root. Use the stroke's own
  tangent and curvature (already bound in `bindGather`) so a fixed/follow angle
  cannot shear the lanes into a fan on curves.
- Rasterize **once** over the stroke's arc. Keep the **existing per-bristle
  reservoir rows** as the state source (load, pigment, pickup, value jitter) — do
  not invent a new per-strand table.
- All four artist properties must be REAL, not faked by draw order: per-strand
  load with dropout, frayed staggered entry/exit, union merge in stroke space,
  strand-level sheen. Never reintroduce a fibre factor on `cover`/`coverage`
  (the 2026-11-28 transparency bug stays dead); no watercolor change.
- **Gate (replaces 009's, both parts required):** (1) like-for-like stroke
  width — the reference pink stroke is 134 px tall, and a px-denominated metric
  compared at any other stroke height is invalid (009's failed gate read as a
  pass at 1024² for exactly this reason); (2) along/across anisotropy of the
  ink-masked band field — targets acAlong 0.882 / acAcross −0.127 (pink) and
  0.818 / −0.156 (blue). The negative across-correlation is the periodic strand
  signature; near-zero means grain, whatever the std says.
  `010-stroke-space-carrier/probe/measure-band.mjs` implements it.
- Carry over from 009 without re-deriving: the accepted G0 set (linear heights;
  the G0 pixel-arc taper with its speed criterion **waived, not passed**; fusion
  r3; correlated cluster placement; the reference light at az 130.1° / el 39.2°
  with sheen removed), the fixture protocol, the neutral identity digests
  (acrylic `1379f37c / 5572b9d4 / f3726c85 / f015702d`, watercolor
  `acd8c77f / 00c17168 / 9fc6aa60 / 7f317f48`), and the ten rejected laws in
  009 §8. An accepted G0 law/scene is never replaced without the artist's
  approval. Strand mode runs with Fibers lanes **off**.
- The final extracted law must pass byte-identity on the **RAW relief digest**,
  not only the 8-bit height map and the white render (009's G0 fixture carries a
  sub-visual LSB debt accepted for the fixture only; a shipped law does not get
  that exemption).
- Final deliverable: `VERDICT.md` with the law as an exact patch against the base
  commit, reference-matched side-by-side at like-for-like stroke width, the
  four-property measurements, the anisotropy table, the size ladder, cost table,
  artifact risk list, identity/parity results and proposed live UAT rows. No
  shipped change.

**Status (2026-12-04): CLOSED ✗ — the one-shot stroke-space lattice + G0 relief
port is rejected; relief paused; no shipped change.** The accepted G0 relief
law is a per-dab accumulation law (`relief += amount_dab · h_dab`), and the
one-shot raster writes each texel once from a single nearest centerline point,
so "height ∝ covering dabs" has no representation there; no amount can restore
it (`CARRIER-THICKNESS-DESIGN.md` §8). The proposed per-arc thickness amount
was not approved, and relief stays paused as an architecture decision, not a
spike step. The directory also holds a **different law** — a forward arc→pixel
grain sweep with its own grain/hair model and its own relief law (S1),
documented in `GRAIN-ENGINE-README.md` / `GRAIN-ENGINE-PROOF.md`. It is **not**
a 010 result; it is handed to **spike 011 (`grain-engine`)**, whose folder is
now the single canonical home of the prototype, the current parameter set and
the accepted checkpoints.

### grain-engine

Can the forward arc→pixel grain sweep reproduce the artist's reference at
like-for-like stroke width, hold the 010 anisotropy gate and the artist's
visual pick, with a costed port plan? Spike 010 closed on its stop condition:
the one-shot stroke-space lattice + G0 relief port is rejected (relief paused).
The successor is a **forward grain sweep** — the brush is swept along the
centreline, every grain stamps its band, and the film is evaluated once per
arc sample. It is a new law (S1), not a G0 port. The prototype already reaches
the reference's strand signature where the per-dab gather read zero (acAcross
−0.106/−0.135 by recorded run vs the reference's −0.127; the per-dab candidate
read +0.003). The artist iterates the prototype directly.

**Requirements:**

- The gate is **like-for-like stroke width** (the reference pink stroke is
  134 px inked) plus the 010 along/across anisotropy targets (acAlong 0.882 /
  acAcross −0.127 for pink; 0.818 / −0.156 for blue) plus the artist's
  **visual pick**. A numeric pass alone is not acceptance.
- Evidence in hand — do not re-derive: `prototype.html`, the accepted
  checkpoints, `grain-params-1337.json`, the reference measurements, the
  like-for-like gate, the 009/010 neutral identity digests (acrylic
  `1379f37c / 5572b9d4 / f3726c85 / f015702d`, watercolor
  `acd8c77f / 00c17168 / 9fc6aa60 / 7f317f48`) and the rejected-road list
  (`GRAIN-ENGINE-PROOF.md` §8). The diagnostic trail stays in
  `010-stroke-space-carrier/GRAIN-ENGINE-PROOF.md`.
- The artist iterates the prototype directly; the current correction round is
  the **entry fan**, the **ragged silhouette** and the **paper slivers**.
- No agent renders, no image generation, no CPU shader twin, no dev server.
  `packages/efx-watercolor` and `app` are untouched. No push.
- The prototype lives in `.planning/spikes/011-grain-engine/` — the single
  home. `SPECS/bristle-strand-engine/` is a one-line pointer (SPECS is
  gitignored); do not create a second working copy.
- The final deliverable is a costed **port plan** (`GRAIN-ENGINE-PROOF.md` §7)
  — including the `gl.ts` geometry constraint: one full-screen-triangle path,
  so the sweep needs a ribbon mesh or an explicit multi-hit loop — not a
  shipped change.
- **Stop condition:** the artist rejects the look after the current correction
  rounds, or the port needs a geometry path the engine cannot carry — record
  and stop; do not re-tune the rejected families.

### dry-bristle-hybrid

Can the 011 forward grain sweep — the accepted strand body — take on the
**dry-bristle qualities** the artist's study supplies (the relief/lighting
surface law, the paper grain read inside the stroke body, and tip-seeded
traces) without losing the strand signature, determinism or the cost? Spike 011
closed PARTIAL: the sweep reached the reference's strand signature
(acAlong/across at like-for-like width, the accepted parameter set, the entry
fan) but not the dry-bristle character. The artist's study (gitignored; the
spike's working clone is `012-dry-bristle-hybrid/brush-demo/`) — an
independent reimplementation of a natural oil brush from reference WGSL
(README + `src`; runs from `dist/index.html`) — is the **law source** for the
missing pieces. It is **not ground truth**: known
deviations are no pickup, no pressure (`PRESSURE` is a constant 0.65) and a
film height that is not conserved paint mass; it also seeds strokes with
`Math.random`. **Base corrected 2026-12-05 (artist-directed):** the work
builds on the study's interactive engine — its live canvas, sliders, demo
strokes, paper contact and surface laws. The spike's working copy is the
tracked clone `012-dry-bristle-hybrid/brush-demo/` (sources in git; `assets/`,
`node_modules/`, `dist/` gitignored); the original study keeps the same UI
changes at the artist's direction. The 011 **committed** prototype remains the
**reference look**
(sha256 `0ad41e8f…`); the earlier 011-based prototype built in this spike is a
**labelled control only** (`prototype-011-control.html`, sha256 `1a677131…`) —
the wrong-base pass, recorded, not developed further. The 011 working-tree
ragged edit stays untested in 011 and is not carried.

**Requirements:**

- **Work in the spike's clone** (`012-dry-bristle-hybrid/brush-demo/`): edit
  `src`, rebuild with `pnpm build`, hand back `dist/index.html`; **no dev
  server**. The artist's live canvas is the evaluation surface for every pass —
  its sliders, demo strokes, paper contact and surface laws stay.
- **Axis 3 first — the structural gap.** Add a hybrid stroke mode: the sampled
  tip seeds the clumps (position / width / load) and a hair/chunk accumulation
  is swept in arc space (the 011 lesson). The study's tip stroke stays the
  control arm. **No per-dab tip stamp in the hybrid; no tip asset in tracked
  files.**
- **Axis 1** — calibrate relief / emboss / lighting amplitude between 011's
  timid emboss and the study's aggressive one; the presets re-shade the same
  painted canvas; **the artist picks on the canvas**.
- **Axis 2** — strengthen the paper grain **inside the stroke body**
  (`naturalDryContact` + burial); **one tooth** drives deposit and relief.
- Gates: the **artist's visual pick**; the **011 anisotropy gate**
  (acAlong 0.882 / acAcross −0.127 at 134 px inked, measured in-page with the
  ported 010 definition); **chunk accumulation / continuous streaks** (no
  K-strokes pasta, no chunk seams); **per-stroke seeded determinism** —
  `Math.random` replaced; the seed is an integer cell and rides the stroke
  record; the 009/010 neutral identity digests (acrylic
  `1379f37c / 5572b9d4 / f3726c85 / f015702d`, watercolor
  `acd8c77f / 00c17168 / 9fc6aa60 / 7f317f48`); and a **costed port plan**
  (`gl.ts`'s one-geometry path stays stage 1 — a ribbon mesh or an explicit
  multi-hit loop).
- Carry over the rejected roads **(009 §8, 011 PROOF §8) — do not re-derive**:
  the 008 tip-advected field; replay-time strips / K-strokes; instanced quads;
  a per-strand table alone; native-bristle narrow profiles; scaling
  cover/coverage by a fibre factor; the Fibers trellis on; the 31-lane comb at
  4.08 px; the 72-hair random bundle; the stratified hair lattice; the
  grid-noise tooth; the per-hair relief; the inverse pixel→arc map; the
  nearest-neighbour profile lookup; the square box tooth filter; the per-grain
  end arc; the per-grain independent undulation phase.
- Guards: **no agent renders, no image generation, no CPU shader twin, no dev
  server**; `packages/efx-watercolor` and `app` get **no changes**; the study
  stays gitignored and the **reference tip asset is not copied into tracked
  files**; no push.
- The 011-based prototype is a **labelled control** — record, do not develop.
  The 011 working-tree ragged-silhouette edit (+368/−109 vs the committed
  blob) is an untested experiment — not part of the base, not copied, not
  evaluated.
- **Stop condition:** the artist rejects the hybrid look after the three axes,
  or the port needs a geometry path the engine cannot carry — record and stop;
  do not re-tune the rejected families.

## Spikes

| # | Idea | Name | Type | Validates | Verdict | Tags |
|---|------|------|------|-----------|---------|------|
| 001 | opaque-acrylic-coverage | coverage-composite-acrylic | standard | Given a per-dab coverage term composited source-over in the pigment layer, when white 240 is painted over blue at Body 100/60/30 and red over blue for 50 strokes at 1080², then the underlayer is hidden at 100 and partly at 60 with no paper-white and no black drift, at lower per-stroke cost than the rev-4 punch path | VALIDATED ✓ — all three criteria pass; Body-0 byte-identical; 0 full-doc draws vs 3613; 4.1× median stroke. See `001-coverage-composite/VERDICT.md` | webgl2, watercolor, acrylic, coverage, performance |
| 002 | acrylic-bristle-deposit | acrylic-bristle-deposit | standard | Given the recorded stroke script and a pinned paper seed, when a per-bristle carrier and 5-nearest deposit are replayed twice, then the exported sheets and the bristle reservoirs are byte-identical; the deposit costs a stated bake/render delta at 1080² and 2K on the real engine; and a last-touch channel's sheet/undo/cache bytes are measured | VALIDATED ✓ — go on all three legs, each conditional: determinism holds when the paper seed is pinned (today it is not — the current engine already fails it), cost +26–29 % bake on the 50-stroke passage and +36–51 % on a 256-bristle acrylic brush, wetness needs an R32F pair at +26.1 MB / +67.1 MB (sheet + undo) and 0 B cached. Frontier follow-up (2026-11-19): the gather composes with the Body-100 coverage composite — combined bake 675.5 ms at 1080² / 1.17 s at 2K (+22.5 % / +17.6 % over shipping at the same Body, +85 % / +111 % over the no-Medium build), no new GPU targets, replays byte-identical. See `002-acrylic-bristle-deposit/README.md` | webgl2, acrylic, bristles, pickup, determinism, performance |
| 003 | acrylic-bristle-deposit | pickup-collapse | standard | Given the band-p100-dry50 drag scene on the real engine, when only the first-dab travel anchor differs (c0ab29b2c vs 5b0cad17f), then the per-dab carried-hue trajectory names the single pickup-chain term behind 211 -> 78 vs 213 -> 205 | VALIDATED ✓ — the term is `uTravel` on the FIRST dab only: 314.99 px (7.61 BW at size 17 / 18.58 BW at size 4) -> pickup 0.75 -> carried hue 77.0 / 73.8 after one dab vs 0 -> 214.5 at HEAD. wet 0.969, touch 1.0, thirst identical; every later dab identical (0.0265 BW, pickup 0.003-0.009). One dab decides the stroke because the core's taps sample its own film and re-mix at ~0.5 %/dab. Gather smear live in both (0.09-0.29). See `003-pickup-collapse/README.md` | webgl2, acrylic, bristles, pickup, travel, wetness, phase-64 |
| 004 | gravity-paint-drips | gravity-run-transport | standard | Given the real engine on a wet acrylic sheet, when a gravity term drives the fluid transport, then paint leaves the stroke and runs downward with a run length that grows with the parameter, and gravity 0 is byte-identical to HEAD | PARTIAL ⚠ — neutrality PASS (all four exports byte-identical at g 0); direction PASS (paint and water move down); monotonic growth FAIL (p90 bottom -16 px at g 0.5, then -14/-13 px as the water collapses). Two named limiters: the pigment-mobility ramp `smoothstep(0.02,0.45,w)` cancels ~95 % of a gravity offset (needs its own 0.004..0.08 gate), and the advected film erodes (mass 2229 -> 995 at g 0.5, -> 480 at g 1). Field offset cannot bead: droplets need a discrete model. Cross scene (horizontal + vertical stroke, both wetted): the drip LEAVES the vertical mark — mask bottom 0.3760 dry control -> 0.3213 (g 0, water bloom) -> 0.2803 (g 1) -> 0.2412 (g 2, 240 ticks), a 41 px / 8 %-of-sheet tongue, monotone with gravity and time. **Patchy gate (artist pick, 2026-11-23):** a document-space value noise (pure function of position, no time/RNG — re-bake-safe by construction) gates gravity, so the mark drips in plaques instead of sagging uniformly. noise 1.0 @ 8 cells: tongue 25 -> 10 px at a 41 px run and better water retention (3709 -> 4746); scale 4 = fewer/larger plaques, 16 = fine grain but shorter run. The narrow-water feed is abandoned (it starves the run: bottom 0.32-0.34, a 12 px tongue that never visibly runs). Longest observed tongue: gain 0.08-0.12, 360 ticks — 72 px / 14 % of the sheet, 36-47 px wide. See `004-gravity-run-transport/README.md` and `results/contact-sheet.html` | webgl2, gravity, fluid, drips, acrylic, determinism, noise, spike-004 |
| 005 | gravity-paint-drips | drip-beading | standard | Given the real engine with the spike-004 gravity run, when a discrete bead is shed from the loaded wet head, then a droplet leaves the mark and runs ahead of the field tongue, its count/size/threshold follow the controls, and gravity 0 plus a dry sheet stay byte-identical to HEAD | NOT ADOPTED ✗ — technically validated, artist-rejected (2026-11-23): the drop trails are not realistic enough, the feature is parked and not implemented. The CPU bead list sheds from the 16-texel wet mask at a threshold, falls at gravity × beadSpeed 1.6 (outruns the tongue), and stamps a faint thread + a full drop every 0.014 doc-uv + a terminal dot, all through the shipped splat and the source-over dab law (no new target, no new shader). Cross scene, g 0.5 / 4 s: bottom 0.2959 (field-only) -> 0.0986; g 1 -> 0.0010; 73 drops over 10 s. Controls: rate 0.3 -> 5 drops (0.1240), size 0.012 -> 0.0654, threshold 0.15 -> 0.1514, speed ×1.0 -> 0.1572 (no detach). Determinism: two runs byte-identical. Neutrality: gravity 0 with beads enabled and the dry acrylic are byte-identical to HEAD, 0 beads (wet peak 0.0107 < 0.05). Cost +31 % at 512²/240 ticks (413 -> 543 ms) including the 4 KB mask readback per 333 ms wave. It is a *running* drop (fed at the wet head, drying as it falls), not a free-falling surface-tension bead. See `005-drip-beading/README.md` and `results/contact-sheet.html` | webgl2, gravity, drips, beads, acrylic, determinism, spike-005 |
| 006 | stroke-layer-transparency | composite-law | standard | Given a stroke layer (its own ink, cover and a lateral alpha field) and a base sheet, when the layer is merged once with band_out = A*band_L + (1-A)*band_S at amount 100 over paper and over an earlier same-visit stroke, then every station of the fade band prints, the core returns the layer's own pigment, every band stays between the two inputs, and a 50 % layer over white reads 50 % darkness through displayBasisGLSL — in the Gouache branch as well as the legacy one | VALIDATED ✓ (conditional) — Q1 only. Mirror gate (CPU mirror of displayBasisGLSL vs the real displayFS) max 1/255 over 291,600 states, 55 % in the Kubelka-Munk branch; end-to-end max 1/255. At 540², band-mix + bounded KM fit: 0–1/255 at every station (t=0…1) over paper and over a same-visit stroke, core exact, between-law violations 0.003 %, 50 %-over-white exact in linear light (0.08/255). The design's literal §3.3 law fails its own 50 % test by 28.95/255 and breaks the between-law on 60–64 % of bands; the 7×16 pseudo-inverse misses the core by 5/255 and breaks it on ~4 %; bare alpha (no cover gate) washes the under-stroke by up to 157/255. Deterministic; paper seed inert (the adapter pins its RNG). **Q3b FAIL:** a single merge draw after an idle GPU is 36 ms median for a 2K stroke rect (size ladder 1×1 0.5 / 512² 0.6 / 1024² 17.5 / full 31.9 ms), so an immediate next stroke waits 36–44 ms against a 20 ms bar; 50/200 ms pauses wait 0.1/0.0 ms. Painting unaffected (+0.4 ms display, 1.7 ms pass), layer allocation +80 MiB (merge writes the engine's existing ink/cover doubles — no new targets). Variants: half-resolve 11.9 ms but max 216/255 (the band cannot be upsampled — pointwise mix of two textured states); rank-one Jacobian exact (max 3) but only 33 ms. **Q3c FAIL by 0.6–1.8 ms:** the 8-band D-optimal fit (bands 1,3,5,7,9,10,11,13) + 4 iterations + rank-one J + a `mix(base, layer, aEff)` seed meets the residual bar exactly (max 2/255, p95 1, 0 over of 1,454,826) at 20.6–21.0 ms felt against a 20 ms bar (interleaved A/B 21.8 vs 19.8 without the seed mix); the brief's 2-iteration combination is 9.4–9.7 ms but max 13; each LM iteration ≈ 5.5 ms and the bar needs four. The band count is the lever (16→8 cuts the cost 30.3 → 19.1 ms, −37 %), the Jacobian is not (~1.0×). **Q4 PASS on the four workbench bars:** live vs merged max 2/255, p95 1, 0 texels over of 8,728,956 at amount 100 and falloff 0/50/100 over paper and over a same-visit stroke; capture round trip of a merged sheet byte-identical; `ink = fit − fixed` write-back ≤1/255; merge bit-identical across draws and processes (visit digest `36a3f71d`); the amount-0 layer path diverges 203/255, so the bypass is mandatory. **Encoder frozen** (8 compiled bands, rank-one J, 4 LM iterations, seed mix, in-place write-back); the engine lifecycle (pointer + scripted stroke-end, bake replay) is the quick's five explicit gates. See `006-stroke-layer-transparency/README.md`, `RESUME.md` and `SPECS/v2.2.0-medium-engine/SPIKE-stroke-layer-FINDINGS.md` | webgl2, watercolor, kubelka-munk, transparency, composite, spectral, phase-64, v2.2.0 |
| 007 | acrylic-fiber-relief | emboss-fiber-lanes | standard | Given an acrylic bristle stroke with Fibers line 70 and Emboss 5, when the relief thickness deposit is multiplied by the film's own fiberLane (line arm), then the display's 5-tap emboss lights a per-bristle groove on every drawn thread measurably above the same stroke at Fiber 0 and above the shipped law, without speckle, with fibers-0 / emboss-0 / watercolor byte-identity | CLOSED ✗ for the look — the law is correct (lane-scale correlation −0.54; factor 0.52–0.56 on the light lanes vs 0.62–0.69 dark) and every identity/parity gate passes (fibers-0 `e5ed3557`, emboss-0 `5f0ad053`, watercolor `1b269174`, layer merge normalised ×1.0000), but the visible emboss energy is 0.919× the shipped law, mean \|shade\| 0.996×, and the ×8 display difference is near-black: the relief already carries maximum per-bristle contrast from the thresholded coverage and a factor ≤ 1 only redistributes it. Fibers-on already costs the emboss 20–34 % of its visible energy (texel energy ×0.80, mean \|shade\| ×0.66). Minimal arm: line only (cells/value thin further). The decoupled contrast arm restores the amplitude (peak 0.0519 vs 0.0476) but not the visible energy (0.338 vs 0.336). Every Emboss-20 diagnostic still shows the coupling reducing lit energy (0.686× shipped). The artist's 2026-11-30 reference (923×421; blue stroke 684×161 with ~13 glossy ribbons, pitch ≈12 px, luma p5/p50/p95 31/69/252 — a 221/255 specular range) shows a 6–10× thread-scale gap and a ~20× highlight-contrast gap against the engine's 1.1–1.9 px lanes and ≈9/255 emboss p95; the recreation at the reference's stroke scale is `results/refscene-{baseline,candidate}.png`. Revised priority: a coarser clump model first, then the sheen depth gate, then a real Fiber relief depth. Next levers: Fiber relief depth, sheen depth gate (0.05/0.35 vs delivered 0.005–0.09), wider emboss tap, relief-only coarser lattice, higher Emboss UI band. Artist-directed follow-ups (2026-12-02): amplification confirms no hidden groove; larger displacement features remove the moiré (alongHP 3.33→2.62, acrossHP 6.95→8.66, no new speckle); the fiber lanes already follow the brush's curvature; a 9-tap coverage blur gives the smoke/cloud relief at ~half the emboss's lit energy. Reference-matched look test: a long gentle sine (or no warp) with the line arm only removes the moiré; the cell arm plus a short/strong sine returns a chevron pattern; the sheen tops out at 46/255 lit delta vs the reference's 253 luma, whose ribbons are 10–12 px wide and partly separated by paper valleys — the wide-clump model's job. See `007-emboss-fiber-lanes/VERDICT.md` §7a. **Closed 2026-12-02: the artist confirmed the reference is real fibre paint (independent strand deposits), not an emboss texture; every field/lane/multi-stroke law was rejected; next step is a bristle-strand engine spike (proposed 008).** | webgl2, acrylic, fibers, emboss, relief, bristles, phase-64, v2.2.0, spike-007 |
| 008 | acrylic-fiber-relief | tip-fibre-field | standard | Given the real generated stipple tip (512² R8, 9.6 % lit, sha256 501d89cf…) in the acrylic bristle gather, when the tip's along axis is sampled at the pixel's stroke arc length (uAlongPx − q.y·uHalfWidthPx) instead of the dab frame, then the dab-period bead chain disappears, the along lanes grow with the stretch L (real regime L = 100…300), the per-stroke seed re-patterns the network, and every untextured / watercolor / mode-off / non-bristle path stays byte-identical | **CLOSED — INVALIDATED for the fibre look; one transferable law handed to a quick.** (A) The tip-advection field cannot reach the reference: at the reference duty it paints 0.255 of a row / paper 0.622 / median gap 30 px vs the reference's 0.88–0.93 / 0.027 / 2 px; a denser tip saturates into a flat band in Studio; the lanes are uniform, non-merging and matte (no per-strand load/taper/merge/sheen); the size ladder collapses at 1024 px (threads become 30–40 px ribbons; relief peak 0.224 → 0.024). No tip parameterisation changes the family. (B) **Stroke-anchored tip sampling removes the dab-period repetition**: the shipped dab-space `tipMask` reprints at every dab (baseline bead lag 47 px, r 0.865); sampling the along axis at the dab-invariant arc length (`alongPx = uAlongPx − q.y·uHalfWidthPx`, `suv.y = alongPx/(2·hw) + per-stroke phase`) shows no bead period at any L. The sign matters: the shipped fiber laws use `+` (`2·dab − arc`), which stays fragmented (5 px runs) at the same L. Phase is per-stroke from the bristle-set seed; identity 4/4 byte-identical (untextured `fbad84ea`, textured `759b583f`, watercolor `f152b2d3`, watercolor+tip `025c346f`); non-bristle stamp byte-identical (`025c346f`). Scope: across stays in the dab frame; no L compression in the quick; rotation/aspect semantics by UAT; bristle gather only. Bristle-strand engine deferred (proposed 009); the artist explores the hairs separately. Evidence JSONs + the 007 reference preserved; no further images. See `008-tip-fibre-field/VERDICT.md` (Finding A / Finding B / Quick handoff) | webgl2, acrylic, bristles, tip, texture, dab-space, arc-length, anti-step, quick-handoff, phase-64, v2.2.0, spike-008 |
| 009 | bristle-strand-engine | representation-bakeoff | comparison | Given a scripted acrylic stroke with N strand identities and a fixed per-stroke seed, when the deposit is carried by (a) replay-time arc strips, (b) an arc-length 1D field keyed on (across, arc) with clump identity, (c) per-strand accumulation targets or (d) instanced strand quads, then each candidate is judged on identity across overlapping dabs, determinism, the four properties (load, start/end taper, merge/split, strand sheen), live/replay fit and per-dab cost | **CLOSED ✗ (2026-12-04) — per-dab gather ceiling reached; a stroke-space carrier is required. 009c/009e superseded by spike 010.** Representation (b) won the bake-off and 009b+009d delivered, but the integrated stroke never reached the artist's look. **Step 0 (the blocking gate) failed structurally, not numerically:** every isolation arm is null within 0.15 — `level ≡ 1`, `loadScale ≡ 1`, flat paper, `emboss 0` (relief peak 0), `vjflat`, `flatgrain`, `tap 0` — so §11 cause 3 (per-mass tone as the colour mosaic) is **refuted**, as are the paper tooth, emboss, jitter, grain and relief tap. The prescribed scalar gate ("low-frequency 4–12 px band noise ≤ the reference") is **scale-invalid**: it passes at 1024² only because the stroke is 2.27× larger (303 px vs the reference's 134 px), and at like-for-like 512² it fails on open-paper gaps rather than mottle — ink-masked, the candidate film is 2.3× SMOOTHER than the reference (7.20 vs 16.55 luma). **Replacement gate: like-for-like stroke width + along/across anisotropy of the ink band field.** The decisive measurement: the candidate's film has **zero** across-stroke coherence (acAcross 0.003, acAlong 0.548) where both references are strongly periodic strands (pink 0.882 / −0.127, blue 0.818 / −0.156) — its variance is isotropic grain, and its only across-structure is 18 open-paper slashes. This is 009r's weld finding, now measured rather than inferred. Steps 1–5 were NOT run: they would be the third tuning round §12/§16 forbid. History preserved below. —  The arc-length clump field is the only candidate with all four properties real in the shipped per-dab pipeline: identity = a partition of the existing bristle carrier rows (load/pickup/pigment), density = clump count/fill, scale = brush-relative pitch, merge = the analytic union of clump profiles (ribbon count 3–18 across a stroke), sheen = the clump cross-section height (`strandH`) + a wider display tap. Identity/determinism: neutral byte-identical on acrylic (`1379f37c / 5572b9d4 / f3726c85 / f015702d`) and watercolor (`acd8c77f / 00c17168 / 9fc6aa60 / 7f317f48`, all four digest lanes), replay identical, flag-off identical, per-stroke seed re-patterns (the seed must be scaled into `hash21`'s integer cell; 0..1 floats are invisible). Cost: identical draws (1,825), targets (4), target bytes (1 MiB/16 MiB) and texels (261k/1.57M per dab at 256²/1024²); +34–42 % stroke time under SwiftShader. Parity: the layer path preserves ridges 6 @ 12.83 px and scales by aEff (0.9657 film / 0.9245 relief); normalized residual p95 3.62/1.94 on the valley edges. Reference side-by-side: candidate blue 6 ridges @ 12.83 px (ref 13 @ 12.4), paper 0.156 (ref 0.027), luma 56/74/255 (ref 31/69/252); candidate pink 20 @ 5.0 (ref 31 @ 4.3), paper 0.028 (ref 0.073), luma 113/137/170 (ref 93/144/253). The baseline paints 20 contiguous 3.85 px lanes; the true 008 stroke-advection control paints sparse wavy noodles (10 @ 7 px / paper 0.449 blue; 14 @ 5.71 / paper 0.543 pink) — the invalidation 008 measured. (An earlier mislabeled tip run showed the shipped dab-space tip, 22 @ 4.41 px / paper 0, because the 008 workbench selects its law at module load and the runner had not forwarded `tipmode=stroke`; the contact sheet is corrected.) Remaining gaps: solid body and the broad near-white crest (the multiplicative sheen tops at ~50/255) → 009b/009d. (a)/(c)/(d) are assessed and fail a structural gate (replay history, sheet mapping, draw-order merge; the 007 K-strokes pasta). **009b+009d (2026-12-03, per the artist's review):** the reference's MID-BODY paper is 0.010 blue / 0.008 pink — its ribbon separation is SHADING, not open paper (its core ridge count is 4 @ 24 px blue / 19 @ 4.26 px pink; the full-crop count is 13 @ 12.4). 009b adds a density spawn law (`count = sizePx / pitchPx`: 12.4 px → 14 clumps blue, 4.3 px → 39 pink), a valley floor 0.55/0.5 that keeps the body continuous (mid-body paper 0.000 both scenes), a stronger per-clump end stagger (blue end ratio 0.284 → 0.435), and within-clump hair lanes that modulate FILM + HEIGHT only (never the cover). The stroke-layer path preserves the taper (sheet 0.076/0.435 vs layer 0.056/0.423) and the structure; normalized white p95 1.74. 009d adds a probe-only ADDITIVE white glint driven by the strand height: blue additive 4 @ gloss 8 lifts \|shade\| p95/max 16.7/42.7 → 113/190 and luma P95 251; pink needs additive 8 (lighter pigment) for P95 223. The glint applies in display modes 2/3 (sheet/white); the live mode-4 pigment path keeps the multiplicative shade. Neutral identity stays byte-identical on both mediums; replay identical; the per-stroke seed re-patterns. Sheets: `results/side-by-side-009b.html`, `results/side-by-side-009d.html`. The control-integrity gate is proven in both directions (an arm mismatch and a hand-edited paper 0.9 abort with no sheet written). See `009-bristle-strand-engine/VERDICT.md` | webgl2, acrylic, bristles, strands, representation, carrier, spike-009 |
| 010 | stroke-space-carrier | stroke-space-carrier | standard | Given a scripted acrylic stroke with a fixed per-stroke seed, when the fibre lattice is evaluated in the stroke's anchored frame (arc = uAlongPx − q.y·uHalfWidthPx, across in the stroke's own tangent/curvature frame) and rasterized ONCE over the stroke's arc instead of once per dab, with the existing per-bristle reservoir rows as the state source, then the film carries per-strand identity with along-stroke coherence (acAlong ≥ the reference's, acAcross negative like the reference's), per-strand load depletion and dropout, a union merge in stroke space, frayed staggered entry/exit, a size-invariant pitch, and byte-identical replay with the flag off | **CLOSED ✗ (2026-12-04) — the one-shot stroke-space lattice + G0 relief port is rejected; relief paused; no shipped change.** The accepted G0 relief law is a per-dab accumulation law with no representation in a one-shot raster (`CARRIER-THICKNESS-DESIGN.md` §8); the per-arc thickness amount was not approved. The forward grain sweep in the folder (`GRAIN-ENGINE-README.md` / `GRAIN-ENGINE-PROOF.md`) is a different law (S1), **not** a 010 result; handed to spike 011 (`grain-engine`). Opened 2026-12-04 on 009's measured ceiling (009 §18): the per-dab union re-lands the lattice in every overlapping dab so ~100 dabs weld every gap (009r), and the resulting film has zero across-stroke coherence (acAcross 0.003) where both references are periodic strands (pink −0.127, blue −0.156). Gate replaces 009's: **like-for-like stroke width (reference pink = 134 px) + along/across anisotropy of the ink-masked band field** (targets acAlong 0.882 / acAcross −0.127 pink, 0.818 / −0.156 blue), implemented in `010-stroke-space-carrier/probe/measure-band.mjs`. Carries over 009's accepted G0 set, fixture protocol, neutral identity digests and the ten rejected laws in 009 §8. Main open fork for the artist: stroke-end one-shot raster vs an incremental live preview of the same law. See `010-stroke-space-carrier/README.md` | webgl2, acrylic, bristles, strands, stroke-space, carrier, arc-length, spike-010 |
| 011 | grain-engine | grain-engine | standard | Given the forward arc→pixel grain sweep prototype at like-for-like stroke width (reference pink = 134 px inked), when the grain/hair model is evaluated on the studio's Cold Press sheet with the current parameter set, then the candidate reproduces the reference's strand signature (gate acAlong 0.882 / acAcross −0.127) and holds the artist's visual pick, and the port is costed | **CLOSED ⚠ PARTIAL (2026-12-05)** — the forward grain sweep reached the artist's reference **strand signature**: the acAlong/across gate at like-for-like width (recorded prototype runs acAlong 0.831–0.838 / acAcross −0.135…−0.106 vs the reference's 0.882 / −0.127), the accepted parameter set and the entry fan. The **dry-bristle qualities** were not reached by this law; they are handed to **spike 012 (`dry-bristle-hybrid`)** as a new investigation. Accepted base, frozen: the committed prototype at `c4edbcce0` (67,681 bytes, sha256 `0ad41e8f…`) + `grain-params-1337.json` (sha256 `d05647da…`) + both checkpoints (`prototype-accepted-1648.html`, sha256 `403d807f…`; `prototype-accepted-1655-paper.html`, sha256 `63bdeb39…`). The uncommitted ragged-silhouette edit in the working tree (+368/−109 vs the committed blob) is an untested experiment — not part of the base, not copied into 012, not evaluated. No renders, no images, no engine/app changes, no push. See `011-grain-engine/README.md` §Results | webgl2, acrylic, bristles, strands, grain, forward-sweep, stroke-space, relief, spike-011 |
| 012 | dry-bristle-hybrid | dry-bristle-hybrid | standard | Given the artist's interactive natural-bristle reference study (gitignored; working copy `brush-demo/`) as the base — its live canvas, sliders, demo strokes, paper contact and surface laws — with the 011 committed prototype (sha256 `0ad41e8f…`) as the reference look and the earlier 011-based prototype as the labelled control, when the tip stroke (study control arm) and the tip-seeded hybrid sweep (sampled-tip clumps; arc-space hair/chunk sweep; no per-dab tip stamp) are painted on the same canvas, the relief/emboss/lighting amplitude is calibrated between 011's timid and the study's aggressive, and the body grain is strengthened through naturalDryContact + burial with one tooth, then the artist picks on the canvas a look that holds the 011 anisotropy gate at like-for-like width (0.882 / −0.127), chunk/streak continuity, per-stroke seeded determinism and the 009/010 identity digests, and the port is costed | **OPEN (2026-12-05) — study-base pass built; artist pick pending.** Working copy: the tracked clone `brush-demo/` (dist sha256 `7a7a21bf…`; the artist's original study, gitignored, keeps the same UI changes at the artist's direction). Base corrected 2026-12-05 (artist-directed): the study's interactive engine is the base; the 011 committed prototype is the reference look; the 011-based prototype is a labelled control (`prototype-011-control.html`, sha256 `1a677131…`), recorded and not developed. Built: the hybrid stroke mode (the sampled tip seeds 7 clumps at size 120 from the real tip; blue-noise hairs; 0.5 px arc sweep with 8 px epochs and one clump normalisation; no per-dab stamp; the tip stamp stays the control arm); three surface amplitude presets + shade floor/ceiling uniforms (011 timid / hybrid / study) on the same canvas; body grain as a deposit body term + paper-relief floor (`max(exp(−h·400), bodyGrain)`); `Math.random` replaced by a per-stroke 32-bit seed with a stroke readout; an in-page `Measure ink band` with the ported 010 definition. Probes: px/ph replay byte-identical (hybrid + tip), reset replays, seed re-patterns, real tip seeds/deposits. Untouched: `packages/efx-watercolor` and `app`; identity digests hold by construction. Pending: the artist's canvas pick, the anisotropy gate at ≈134 px, continuity. Port plan costed in the README; no port started. | webgl2, acrylic, bristles, strands, grain, dry-brush, relief, emboss, paper-grain, tip, hybrid, study-base, spike-012 |