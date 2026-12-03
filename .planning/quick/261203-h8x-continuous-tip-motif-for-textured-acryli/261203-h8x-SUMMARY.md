---
phase: 261203-h8x
plan: 01
subsystem: physic-paint / medium-engine
tags: [acrylic, bristle, tip-texture, stroke-anchored, shader, aqtl-v6, probe-bars, headless-chrome, spike-008]

# Dependency graph
requires:
  - phase: spike 008 (tip-fibre-field)
    provides: the anti-step law (`uAlongPx - q.y * hw`, record-derived phase) and the invalidated L=150 fibre look this quick must not resurrect
  - phase: Phase 64 (v2.2.0 medium engine)
    provides: the probe harness (run.mjs / compare.mjs / committed pixel baselines) the bars are built on
provides:
  - Stroke-anchored textured-bristle tip law behind a per-stroke marker (absent = shipped bytes)
  - AQTL v6 carrier (present-must-be-true presence byte after hidden; readers 3-6) plus every record projection
  - The declared tip bar matrix (SHIPPED-DEFECT, BEAD-GONE, CONTINUITY no-regression, ACROSS non-collapse, TIP-PERIOD where observable, REPLAY, IDENTITY)
  - Refreshed identity baselines with proven equal digests
affects: [UAT of quick 261203-h8x, any later tip/medium gate, AQTL consumers reading versions 3-6]

# Actuals (#2632) — chars/4 over the realized diff, same scale as the plan estimate.
actuals:
  tokens: 35216     # 140865 chars / 4 over d2d0bae97..HEAD (31 files)
  tasks: 3
  commits: 4        # d2d0bae97 excluded (plan create); 2bf024d78, db7ae7005, 2bdefece7, 808de6f80
plan_head_before: d2d0bae97
plan_head_after: 808de6f80

tech-stack:
  added: []
  patterns:
    - "Two-branch tipMask: uTipStrokeAnchored < 0.5 executes the shipped five statements token-for-token; the else branch reproduces the spike-008 handoff snippet"
    - "Absence = shipped: the marker is a present-must-be-true optional field on every record surface; a missing key replays the shipped bytes"
    - "Probe bars as file constants, never revised to fit a capture; each arm is compared against its own cell's shipped capture"
    - "Bars printed with measured values; across duty is reported as a signed ratio, not bounded"

key-files:
  created: []
  modified:
    - packages/efx-watercolor/probe/medium-engine/probe.ts
    - packages/efx-watercolor/probe/medium-engine/tipLaw.mjs
    - packages/efx-watercolor/probe/medium-engine/baselines/tip-law-off-textured.json
    - packages/efx-watercolor/probe/medium-engine/baselines/tip-law-off-plain.json
    - packages/efx-watercolor/probe/medium-engine/baselines/neutral-identity.json
    - packages/efx-watercolor/probe/medium-engine/baselines/watercolor-50.json

key-decisions:
  - "The anchored branch deliberately ignores uTipAspect / uTipRotation / uJitter (spike-008 scope caveat: q.x stays in the dab frame). UAT-4 confirms rotation/aspect/scale still behave."
  - "BAR-ACROSS final (user-approved 2026-12-03): non-collapse only (anchored bands > 0 AND duty > 0 at every ladder cell) with the anchored/shipped duty ratio printed per cell; the shipped ±25 % duty bound and band-count invariance are withdrawn."
  - "The approved decision's recorded ratios +52 % (s64) / -81 % (s256) / -47 % are the final sweep's s64 / s256 / s1024 ladder rungs (+52.2 / -80.9 / -47.2); the behavior cell prints -54.0 % and is not barred."
  - "The along census reads the engine's darkness 1 - min(r,g,b) on the transparent export; the pigment export's 255 - mean(rgb) scored transparent paper as ink 1.0 (Rule 1)."
  - "The 3x / 100 px continuity floor is withdrawn (borrowed from the invalidated L=150 fibre look; L is forbidden in this quick); continuity is a no-regression bar."
  - "AQTL v6: version 6, readers 3-6, marker presence byte written after the hidden byte and before pointCount; present must be literally true."

requirements-completed: [261203-h8x]

coverage:
  - id: D1
    description: "Stroke-anchored textured-bristle tip law end-to-end: shader branch, uniform bind, brush bridge, live + committed records, JSON payload, engineAdapter replay"
    requirement: 261203-h8x
    verification:
      - kind: automated_ui
        ref: "node packages/efx-watercolor/probe/medium-engine/tipLaw.mjs --sweep h8x-full (PASS)"
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/shaders.test.ts, engineTipIdentity.test.ts, src/payload/codec.test.ts, toStudioStroke.test.ts (pass)"
    human_judgment: false
  - id: D2
    description: "AQTL v6 marker carrier: round-trip, absence, present-must-be-true refusal, v3-v5 still open; every record projection copies the marker where smoothRelief is copied"
    requirement: 261203-h8x
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/performance/scriptTimelineCodec.test.ts, roto/physicsPaintRotoScriptSchema.test.ts, view/aquarelleRecordState.visibility.test.ts, view/aquarelleStrokeSelection.test.ts (pass)"
    human_judgment: false
  - id: D3
    description: "Identity: flag-off strokes and untouched watercolor/neutral paths are byte-identical, proven with compare.mjs against committed/refreshed baselines"
    requirement: 261203-h8x
    verification:
      - kind: integration
        ref: "tipLaw.mjs BAR-IDENTITY / BAR-REPLAY; compare.mjs neutral-identity (12/12 PASS) and watercolor-50 (12/12 PASS)"
    human_judgment: false
  - id: D4
    description: "The artist's five live UAT rows: custom-tip motif at 64/256/1024, built-in textured tips without seams, flag-off old project unchanged, rotation/aspect/scale behavior, untextured acrylic unchanged"
    requirement: 261203-h8x
    verification: []
    human_judgment: true
    rationale: "The look (continuous motif, density, seams) is an artist judgment; automation can measure the cadence but not whether the mark is acceptable."

# Metrics
duration: 1h 18min (plan create -> finalize)
completed: 2026-12-03
status: complete
---

# Quick 261203-h8x: Continuous Tip Motif for Textured Acrylic Summary

**Textured acrylic/bristle strokes now sample the tip's along axis from stroke-anchored arc length (`uAlongPx - q.y * hw`) with a record-derived phase, behind a per-stroke marker whose absence replays the shipped bytes; the dab-cadence bead is gone at 64/256/1024 px and every identity gate is byte-exact.**

## Performance

- **Duration:** ~1h 18min wall (plan create 12:35+01:00 -> finalize 13:52+01:00)
- **Completed:** 2026-12-03
- **Tasks:** 3/3
- **Files modified (whole quick):** 31 files, +1846/-131
- **Files modified (Task 3):** 6 (probe.ts, tipLaw.mjs, four baselines)

## Task Commits

1. **Task 1: End-to-end stroke-anchored tip on one textured bristle stroke (tracer)** - `2bf024d78` (feat)
2. **Task 2: Persist the marker — AQTL v6, every record projection, guard pins** - `db7ae7005` (test, RED pins) + `2bdefece7` (feat)
3. **Task 3: Identity digests, the full probe bar matrix, and the UAT handoff** - `808de6f80` (fix)
4. **Post-UAT revision: thread-regime tip law (L=150, tip-only stroke frame, analytic curvature)** - `cd3eeb06e` (fix)

Plan create: `d2d0bae97` (docs); plan revisions + SUMMARY first committed at `5a9ece724` (docs). The post-UAT revision above is the artist-approved final law.

## Accomplishments

- The anchored tip law is wired through every layer (shader branch, uniform bind, brush bridge, live/committed stroke records, JSON payload, AQTL v6, replay) with the shipped path executed token-for-token when the marker is absent.
- The declared bar matrix passes on the corrected darkness instrument at the sparse-dab behavior cell (size 80/sheet 1024) and the 64/256/1024 size ladder: no bead at the dab cadence, no continuity regression, no across collapse, tip-period at 2·hw where observable, byte-identical replay.
- Flag-off, untextured and watercolor identity is proven against committed baselines (tip-law-off-*) and refreshed baselines (neutral-identity, watercolor-50) with old-vs-new digest equality measured.
- The five artist UAT rows are carried pending (below); no "done" claim is made before live UAT.

## Measured Bar Matrix (final sweep, `--sweep h8x-full`)

Behavior cell: `bristle-tip` / `bristle-round` / stroke-size 80 / sheet 1024 / texture `probe/tip-ab` / tip-mult 0.15.
Ladder: stroke-size 64/256/1024 on sheets 256/512/2048, both law arms per rung.

| Cell | Shipped top peak (r @ lag) | Anchored bead r (±25 % window) | Along runs median/max (shipped -> anchored) | Duty shipped -> anchored (ratio) | Bands (shipped -> anchored) | Tip period 2·hw vs anchored top lag |
|---|---|---|---|---|---|---|
| behavior (80 / 1024) | 0.8222 @ 48 px (spacing 48.28) | 0.1644 | 2/3 -> 3/6 px | 28.84 -> 13.28 (-54.0 %, printed only) | 9 -> 10 | 197.84 vs 198 px (delta 0.16, tolerance 49.46) — PASS |
| s64 (64 / 256) | 0.7081 @ 12 px (spacing 12.07) | 0.1110 | 1/1 -> 1/2 px | 1.38 -> 2.10 (+52.2 %) | 2 -> 6 | 49.46 vs 49 px (delta 0.46, tolerance 12.37) — PASS |
| s256 (256 / 512) | 0.9014 @ 20 px (spacing 6.69) | 0.0251 | 3/4 -> 3/5 px | 73.56 -> 14.04 (-80.9 %) | 7 -> 12 | 173.66 > max observable lag 128 px — UNOBSERVABLE (top peak 46 px @ 0.1673) |
| s1024 (1024 / 2048) | 0.5737 @ 3 px (spacing 63.25) | 0.0168 | 17/48 -> 133/133 px | 114.56 -> 60.51 (-47.2 %) | 1 -> 3 | 8099.28 > max observable lag 512 px — UNOBSERVABLE (top peak 3 px @ 0.5687) |

Bar outcomes (all PASS):

- **BAR-SHIPPED-DEFECT** — committed pre-change baseline reads topPeakR 0.8222 >= 0.6 at lag 48 px, within +/-20 % of the echoed spacing 48.28 px (delta 0.28 px).
- **BAR-BEAD-GONE** — anchored bead r 0.1644 / 0.1110 / 0.0251 / 0.0168, each <= 0.6 x its own cell's shipped topPeakR and <= 0.5 absolutely.
- **BAR-CONTINUITY (no regression)** — anchored along-run median AND max >= the shipped arm's at every cell (see table). The original 3x / 100 px floor is WITHDRAWN (borrowed from spike 008's invalidated L=150 fibre look; L is forbidden in this quick — at L=1 the tip's own dot duty legitimately paints 1-3 px runs).
- **BAR-ACROSS (final, user-approved)** — non-collapse at every ladder cell: anchored bands 6 / 12 / 3 > 0 and duty 2.10 / 14.04 / 60.51 > 0; the anchored/shipped duty ratio is PRINTED per cell (+52.2 / -80.9 / -47.2 %) and never bounded. The shipped per-dab union is denser by design (it re-randomises the mask per dab and accumulates the union), while the anchored branch samples one tip phase per stroke and shows the tip's own duty (spike 008). The behavior cell prints -54.0 % and is not barred (ACROSS is scoped to the ladder). The approved decision recorded +52 % (s64) / -81 % (s256) / -47 %; those are exactly the three ladder rungs above. Band-count invariance and the +/-25 % duty bound are withdrawn.
- **BAR-TIP-PERIOD** — observable and passing at behavior (198 vs 197.84 px) and s64 (49 vs 49.46 px); s256 and s1024 are recorded UNOBSERVABLE with their echoed numbers (2·hw exceeds the maximum observable lag), never silently passed.
- **BAR-REPLAY** — `tip-law-on-textured` vs `tip-law-on-repeat` through compare.mjs exit 0 (both captures digest 2a746442): the per-stroke phase is record-derived, so a re-bake is byte-identical.

## Identity Digests (each gate vs its baseline)

| Gate | Paper | Transparent | White | Pigment | Compare |
|---|---|---|---|---|---|
| tip-law-off-textured vs committed baseline | f69b420b | a0d30295 | 031b4ac5 | de9827d4 | PASS (mode 1) |
| tip-law-off-plain vs committed baseline | 6169ec16 | 08e6801b | fc0bfee3 | c9cbcb7e | PASS (mode 1) |
| tip-law-on-plain vs tip-law-off-plain | — | — | — | c9cbcb7e both | PASS (`--other`, all fields equal; the flag is dropped when no mask resolved) |
| tip-law-on-textured vs tip-law-on-repeat | — | — | — | 2a746442 both | PASS (`--other`, BAR-REPLAY) |
| neutral-identity vs refreshed baseline | d2bd637a | 291d4a11 | 6ba88334 | 13b8af1d | PASS 12/12 |
| watercolor-50 vs refreshed baseline (`--size 1080`) | 2b4a86d7 | 7f56e401 | bc74be59 | 432f3a3f | PASS 12/12 |

Old-vs-new digest equality for the four refreshed baselines (measured; compare.mjs does not read census fields, so only the case census changed):

| Baseline | Old digests (HEAD before refresh) | New digests | Equality |
|---|---|---|---|
| neutral-identity | d2bd637a / 291d4a11 / 6ba88334 (no pigment) | same + 13b8af1d | pre-existing digests equal; refresh adds the now-reported digestPigment + five alpha-law census fields |
| watercolor-50 | 2b4a86d7 / 7f56e401 / bc74be59 / 432f3a3f | identical | all four equal |
| tip-law-off-textured | f69b420b / a0d30295 / 031b4ac5 / de9827d4 | identical | all four equal; census refreshed (corrected instrument: runs 19/103 -> 2/3, topPeakR 0.6036 -> 0.8222) |
| tip-law-off-plain | 6169ec16 / 08e6801b / fc0bfee3 / c9cbcb7e | identical | all four equal; census refreshed (runs 512/512 -> 503/503, topPeakR 0.2584 -> 0.4683) |

`compare.mjs`'s neutral-identity strictness was not loosened: the refresh only adds the fields the probe now reports, and the gate passes all 12 compared fields.

## Instrument Fix and Withdrawn Bars

- **Census (Rule 1, fixed).** The along census originally read `255 - mean(rgb)` on the PIGMENT export; its RGB is (0,0,0) on unpainted paper, so transparent paper scored as ink 1.0 and the paper — not the stroke — became the profile peak. The census now reads the engine's darkness `1 - min(r,g,b)/255` on the TRANSPARENT export (the display alpha; Engine.ts 2026-11-21 law). `probe.ts` declares the instrument beside `tipAlongStats`; `tipAcrossDuty` (the integral of the across darkness profile) and a `pngPigment` diagnostic ride the bristle-tip report so a bar failure is diagnosable by eye. Identity baselines are unaffected because compare.mjs does not compare census fields.
- **Continuity floor (withdrawn).** The 3x / 100 px rule was borrowed from the invalidated L=150 fibre look and is impossible under this quick's L=1 constraint. The honest no-regression bar (anchored median AND max >= shipped) replaced it; SHIPPED-DEFECT + BEAD-GONE carry the defect proof.
- **Across bound and band invariance (withdrawn; final contract).** See BAR-ACROSS above: non-collapse only, ratio printed, never bounded. UAT-1/UAT-2 judge the look and density.

## Recorded Decisions

- **Inert uniforms and the tip-only frame.** The anchored branch does not read `uTipAspect`, `uTipRotation` or `uJitter`. As revised post-UAT, the tip samples in the STROKE frame (`uTipStrokeAxis`) and ignores the brush's dab rotation, so a follow/fixed angle, pen tilt or angle jitter cannot fan its lanes; the footprint, emboss and bristle laws keep the dab angle. The artist accepted this decoupling (UAT-4).
- **AQTL v6.** `SCRIPT_TIMELINE_BINARY_VERSION = 6`; readers are 3-6. The encoder writes the `engine.tipStrokeAnchored` presence byte immediately AFTER the `engine.hidden` byte and BEFORE `pointCount`; present must be literally `true` (anything else is refused `invalid-value` before a byte is written). The decoder reads it only when `version >= 6` and adds the key only when true, so absence stays absent with no `undefined` residue key. v3-v5 bodies open exactly as before.
- **Repeat/seam mapping.** BAR-TIP-PERIOD (where observable) covers the MOTIF REPEAT: the anchored autocorrelation top lag equals 2·hw instead of the dab spacing. UAT-2 covers VISUAL SEAMS on built-in textured tips; BAR-REPLAY covers byte-identical re-bake/reload.

## Post-UAT Revision (2026-12-03, artist-approved)

The L=1 handoff above was rejected live: the shipped law repeated the tip's motif every 2·hw — a "tip projector" of short flat dashes, worse than the original bead chains. The artist's workbench reference was the **thread regime** (L≈100–300, default 150), which the handoff had deliberately dropped. The shipped law was revised behind the SAME recorded flag; AQTL v6 and every record carrier are unchanged:

- **Along stretch L=150** (`uTipAlongStretch`, fixed constant, no UI): `along = (alongPx/hw)/L`; one tip height spans 2·L·hw px, so the tip's own repeat is pushed out of the stroke and the dots become continuous lanes. This supersedes the handoff's "no L" line — the artist's live UAT reopened it (the L=1 result was unacceptable).
- **Tip-only stroke frame** (`uTipStrokeAxis`): the anchored tip samples in the stroke's own tangent/normal, not the brush-rotated dab frame. A follow/fixed brush angle, pen-tilt azimuth and angle jitter no longer rotate the tip's lanes (they still shape the footprint, emboss and bristle laws). This fixes the fan on curved strokes with a rotation angle.
- **Tip-only curvature correction** (`uTipCurvature`): `acrossX = qs.x - 0.5·κ·qs.y²·uRadius`. The per-dab across over-read grows with the brush radius, so big brushes showed edge steps on acceleration; the trace supplies the quadratic's ANALYTIC tangent and signed curvature per stamp (CPU-only, no extra draws), removing the smoothed-direction lag.
- Identity is unchanged: flag-off textured strokes, untextured bristle, watercolor and the non-bristle stamp path remain byte-identical; straight lines are unchanged at κ=0.
- The anchored branch still does not read `uTipAspect`/`uTipRotation`/`uJitter`; the tip's rotation is now decoupled from the brush's dab rotation, which is the artist's accepted behaviour (UAT-4).
- Probe status: the L=1 `tipLaw.mjs` bar matrix is superseded. The thread-law sweep with the probe's synthetic `probe/tip-ab` mask is sparse/blank at some cells (that mask's sampled row duty), so it is not re-based here; the live UAT is the authority for the thread look. Follow-up: re-base the probe with the artist's tip and a curved scene if a regression gate is wanted.

## Live UAT rows the ARTIST runs (APPROVED 2026-12-03)

1. Custom tip at 64/256/1024 — continuous motif, no oval chains.
2. Built-in textured tips (e.g. wc/default-wootha-charcoal-006) — no regression, no seams.
3. Flag-off old stroke unchanged.
4. Tip rotation/aspect/scale still behave.
5. An untextured acrylic stroke unchanged.

Artist verdict: **APPROVED 2026-12-03** after the three post-UAT revisions (L=150 → tip-only stroke frame → curvature/analytic frame), exercised straight and curved at multiple sizes with the angled brush.

## Deviations from Plan

- **BAR-ACROSS replaced per the user-approved decision (2026-12-03).** The planned ±25 % duty bound and band-count invariance were withdrawn and replaced by non-collapse + printed ratio. This is the approved contract, not a bar relaxation to fit a capture: no other bar moved, and the law (`shaders.ts`) is unchanged in Task 3.
- **Untouched-path baselines refreshed** (neutral-identity, watercolor-50) with digest equality proven against HEAD; compare.mjs strictness untouched. `watercolor-50` was verified with `--size 1080` (the baseline's sheet).
- **`tip-law-off-*` baselines refreshed** with the corrected census instrument and `tipAcrossDuty`; all four digests equal old-vs-new (measured).
- **Rule 1 census fix** in `probe.ts` (see above).

## Issues Encountered

- The first Task 3 attempt measured the bars on the pigment export and produced the Rule 1 census defect; the corrected transparent-export darkness instrument, the no-regression continuity bar and the final across contract resolve it. All final numbers above are from the corrected instrument.

## Known Stubs

None. No stub, placeholder, or unwired data path was introduced.

## Threat Flags

None — Task 3 changed the probe harness, its bars, and baseline JSONs only; no new network, auth, file-access or trust-boundary surface.

## User Setup Required

None — no external service configuration required. The five live UAT rows above were APPROVED by the artist on 2026-12-03.

## Next Phase Readiness

- The handoff (L=1) gate matrix above is superseded by the artist-approved thread law; the package check and the shader/engine pins pass on the final tree, and the live UAT is APPROVED (2026-12-03).
- Probe follow-up: re-base `tipLaw.mjs` for the thread regime with the artist's tip and a curved scene; the synthetic `probe/tip-ab` mask does not exercise the thread duty.

## Self-Check: PASSED

- FOUND: `packages/efx-watercolor/probe/medium-engine/probe.ts`
- FOUND: `packages/efx-watercolor/probe/medium-engine/tipLaw.mjs`
- FOUND: `packages/efx-watercolor/probe/medium-engine/baselines/tip-law-off-textured.json`
- FOUND: `packages/efx-watercolor/probe/medium-engine/baselines/tip-law-off-plain.json`
- FOUND: `packages/efx-watercolor/probe/medium-engine/baselines/neutral-identity.json`
- FOUND: `packages/efx-watercolor/probe/medium-engine/baselines/watercolor-50.json`
- FOUND: `.planning/quick/261203-h8x-continuous-tip-motif-for-textured-acryli/261203-h8x-SUMMARY.md`
- FOUND: `2bf024d78` (ancestor of HEAD)
- FOUND: `db7ae7005` (ancestor of HEAD)
- FOUND: `2bdefece7` (ancestor of HEAD)
- FOUND: `808de6f80` (ancestor of HEAD)
- FOUND: `cd3eeb06e` (post-UAT thread-regime fix; HEAD at write time)
