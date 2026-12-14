---
phase: 261206-dui
plan: 01
subsystem: painting
status: complete
tags:
  - efx-watercolor
  - brushes
  - acrylic
  - bristle
  - solid-bristle
  - medium-engine
  - probe-harness
  - surface-law
  - display-variant
  - gather-tooth

# Dependency graph
requires:
  - phase: 261203-h8x
    provides: stroke-anchored textured-bristle tip law (FROZEN — untouched by this quick)
  - phase: 261206-bz1
    provides: Solid Bristle response row ('bristle-solid', landing bag, procedural tip)
  - phase: spike-012
    provides: the dry-bristle study's surface law (study-src/renderer.js:47-145), ported verbatim
provides:
  - generated display surface variants (displaySurfaceFS / displaySurfaceLayerFS) sharing the shipped ten samplers and uniform set
  - sheet-sticky surfaceLaw flag ('bristle-solid' only) riding SheetSnapshot through captureSheet/restoreSheet
  - brush-strict paper.g gather tooth gate (BRISTLE_GATHER_SURFACE + four surface consumers)
  - calibration constants SOLID_FILM_SCALE / SOLID_PAPER_DEPTH / SOLID_TOOTH_LO / SOLID_TOOTH_HI in bristles.ts
  - the full measured G1-G6 gate matrix
affects: [Studio paint display for bristle-solid sheets, probe harness, SheetSnapshot format]

# Actuals (#2632) — pairs with the plan's `estimate` (45000 tokens / 3 tasks).
# Same estimateTokens scale (chars/4 over the realized diff), never a harness token count.
actuals:
  tokens: 20603
  tasks: 3
  commits: 6
  plan_head_before: 62f1de398b3aa93aff52d34dc96f292e3f4e96fd
  plan_head_after: 56542b9612ab4db5de5dcfdc430bf98574c8124f

tech-stack:
  added: []
  patterns:
    - "generated display variants: displaySource(layer, surface=false) — the neutral arm is the shipped text byte-for-byte, so neutral purity is pinned by construction"
    - "one calibration-delivery rule: DISPLAY calibration compile-time (interpolated into the generated GLSL, no uniform), GATHER calibration runtime uniforms (uSolidToothLo/Hi), all four values sourced once from bristles.ts"
    - "brush-strict selection: the gather tooth gate keys on this.brush.id === 'bristle-solid'; the display surface keys on the sheet flag — never mixed"
    - "the surface block samples the SAME reliefAt(union) helper as the shipped emboss, so live-layer vs committed parity holds by construction"

key-files:
  created:
    - packages/efx-watercolor/src/playground/surfaceLaw.test.ts
  modified:
    - packages/efx-watercolor/src/playground/shaders.ts
    - packages/efx-watercolor/src/playground/Engine.ts
    - packages/efx-watercolor/src/playground/bristles.ts
    - packages/efx-watercolor/src/playground/liveSeed.test.ts
    - packages/efx-watercolor/src/playground/scattering.test.ts
    - packages/efx-watercolor/probe/medium-engine/probe.ts
    - packages/efx-watercolor/probe/medium-engine/compare.mjs
    - packages/efx-watercolor/probe/medium-engine/harness.test.ts

key-decisions:
  - "Solid Bristle Q2 ships as generated display variants, not a uniform-gated block: displayFS/displayLayerFS stay byte-identical to the shipped text (neutral-purity pins + emboss/featherNoise/relief suites green WITHOUT edits)."
  - "The surface flag is sheet-sticky and set ONLY by a bristle-solid stroke's first dab (beginBristles); a mixed sheet re-lights whole — accepted (D-1); DocumentSnapshot is deliberately untouched and the restore() stale-flag gap is recorded below."
  - "The gather tooth gate is brush-strict ('bristle-solid'), never the sheet flag: the deposit's own reference is the brush, and existing brushes keep their ground truth."
  - "G5's plan-authored settle bar (EDGE_POLISH_P95 = 1) is measured RED and proven defective against its own pre-change reference — the bar belongs to a different instrument (edgePolishP95, the edge-layer coefficient settle). No bar, law or baseline was changed; the decision is left to the orchestrator/user."
  - "UAT: the Studio session is the authority for the study surface's read and the mixed-sheet re-light — UAT row human_needed."

metrics:
  duration: "~21 min of committed work (first commit 2026-12-06 10:51:30 CET → final commit 11:11:28 CET; captures and the G5 diagnosis included)"
  completed: "2026-12-06"

requirements-completed: [261206-dui]
---

# Phase 261206-dui Plan 01: Solid Bristle Q2 — the study surface law on the shipped display Summary

**One-liner:** Solid Bristle Q2 lands a sheet-sticky study surface display (film coupled to the paper tooth, wide-mixed ±1/±2 px relief normals, 8-direction groove occlusion, hue-tinted shade, paper tint, Blinn glint) plus a brush-strict `paper.g` gather tooth gate — existing brushes proven byte-identical, R16F precision held at both sizes, display cost within the sub-frame bar; the plan's G5 settle bar is measured RED and proven defective against its own pre-change reference.

The 261203-h8x tip law is FROZEN: no tip file, tip sampling or tip baseline was touched anywhere in this quick.

## What Was Built

- **Task 1 (instrument-only commit, then the pre-change reference):** `digestRelief` (FNV-1a over the full-sheet relief `readHalf`), `surfacePrecisionReport` (bristle-tip + bristle-solid only), `edgeRimScript(brushId)` brush operand, and the additive `compare.mjs` digestRelief block (outside `FIELDS`, durations never compared). Commit `4f8c17290`, plus the probe-only fix `bf2e94162` (the solid tip arm carries the preset's landing Emboss because the acrylic MEDIUM record pins emboss 0 — the round arm stays byte-identical). The nine `q2pre-*` captures were produced by this engine-clean tree.
- **Task 2 (display surface + sticky flag):** `displaySource(layer, surface=false)` generator whose neutral arm is the shipped text verbatim; `displaySurfaceFS` / `displaySurfaceLayerFS`; `surfaceLaw` field + five plumbing sites; lazy `surfacePrograms ??=` four-way pick in `drawDisplay`; the study constants in `bristles.ts`; the new `surfaceLaw.test.ts` pins (commits `400503180` RED, `33e5ca1c9` GREEN).
- **Task 3 (gather tooth gate + gates + SUMMARY):** `bristleGatherSource(extended, surface=false)` with the SINGLE tooth-line replacement (rimClean mix preserved), surface-only `uPaper`/`uSolidToothLo`/`uSolidToothHi` declarations, four surface consumers built by ONE `.replace(BRISTLE_GATHER, () => BRISTLE_GATHER_SURFACE)`; brush-strict branch in `gatherProgram`; `bindGather` binds `uPaper` at unit 11 and uploads both floats unconditionally (commit `f420af991`). Stale-pin scope fix commit `56542b961`.

## Gate Matrix (measured)

The plan's verify block was executed as authored. Outcome: **every gate green except G5, whose failure is proven to be a plan-level instrument defect (see G5) — the bar was not changed, no optimisation was attempted, no baseline was refreshed.**

### G1 — identity of existing brushes: PASS

Committed baselines (read-only, no refresh):
- `compare.mjs neutral-identity` — PASS, all 12 fields equal (pigment `13b8af1d`, bake 29 ms, render 21 ms).
- `compare.mjs watercolor-50` — PASS, all 12 fields equal (pigment `432f3a3f`, bake 874 ms, render 108 ms).

`--other` same-session compares (all fields + all five digests equal, exit 0):

| compare | digests (paper / transparent / white / pigment / relief) |
|---|---|
| q2-final-round-1080 vs q2pre-bristle-tip-round | 871d1106 / c31898cd / 7c912a04 / 041689d2 / 9ee817c5 — IDENTICAL |
| q2-final-round-2k vs q2pre-bristle-tip-round-2k | 513f2d14 / 694a1829 / 5868b3be / 4a4de345 / 1b1c9dc5 — IDENTICAL |
| q2-final-emboss-round vs q2pre-emboss-smooth | ef5d9300 / 4377308e / 2a8fdc86 / 3430427d / 9675cbbf — IDENTICAL |
| q2-final-feather-round vs q2pre-feather-noise | e8db71dc / f3c7ff2f / 05b1a7bf / 28fd4513 / 9ee817c5 — IDENTICAL |
| q2-final-edge-rim-round vs q2pre-edge-rim-round | 0b7a3aa1 / 0e4bb2b1 / 938edf37 / 5e233ca0 / 3b849dc5 — IDENTICAL |

### G2 — new-response relief present: PASS

- `digestRelief` moved: pre `7a970ee9` → final `2348922e` at 1080² (2K: pre `b4b92ab7` → final `f04df83f`).
- `surfacePrecision` positive at both sizes (final solid captures):
  - 1080²: coveredTexels 25587, reliefCoverage 0.0219, reliefMean 0.001423, reliefPeak 0.1031, reliefRoughness 7.91e-5.
  - 2K: coveredTexels 92691, reliefCoverage 0.0221, reliefMean 0.001430, reliefPeak 0.1031, reliefRoughness 3.75e-5.

### G3 — study surface differs: PASS (primary path; the emboss-smooth fallback was never needed and never run)

`compare.mjs q2-final-solid-1080 --differs-from q2pre-bristle-tip-solid` — PASS on paper, transparent and white:

| digest | pre | final |
|---|---|---|
| paper | 5c5a1471 | fad66d42 |
| transparent | 2c941b88 | 0b929dd0 |
| white | c27d39a7 | d6c3e953 |

Explicit `digestPigment` assertion on the same pair: `e1f4ecb7` vs pre `c0f1160d` — differs. (Secondary Task-2-tree reading: `q2-bristle-tip-solid` differed on all three `--differs-from` digests and on pigment `d975f670` vs `c0f1160d`, confirming the display law was visible before the gather landed; its `digestRelief` was unchanged `7a970ee9`, correct for a display-only change.)

### G4 — per-stroke determinism: PASS

- `q2-final-solid-1080 --other q2-final-solid-repeat`: all 12 fields + all five digests equal (pigment `e1f4ecb7`, relief `2348922e` both).
- `q2-final-solid-2k --other q2-final-solid-2k-repeat`: equal (pigment `be26a350`, relief `f04df83f` both).
- Task 2 pre-check: `q2-bristle-tip-solid --other q2-det-check` equal.

### G5 — live-vs-committed parity: RED — plan-level gate instrument defect

Measured with the plan's exact script (paired finite stations of `edgeRimProfiles` lateral + tip × dark + chroma, p95 of |committed − live| × 255, bar `EDGE_POLISH_P95 = 1`):

| capture | tree | p95 | max | paired stations |
|---|---|---|---|---|
| q2pre-edge-rim-round | instrument-only (pre-engine-change) | **38.454** | 90.295 | 1206 |
| q2-final-edge-rim-round | final | 38.454 | 90.295 | 1206 |
| q2pre-edge-rim-solid | instrument-only (pre-engine-change) | 38.377 | 90.347 | 1206 |
| **q2-final-edge-rim-solid** | **final** | **39.168** | **88.918** | **1206** |

**Verdict: the gate as authored in the plan FAILS (exit 1), and its own pre-change reference fails it too (q2pre-edge-rim-round = 38.454 > 1).** The bar of 1/255 belongs to a different instrument — `edgePolishP95` (the edge-layer scenario's coefficient round-trip settle, compare.mjs:1622) — not to the rim-profile display settle. Mechanism: the "committed" arm is the mode-2 transparent export rendered through the display program, where the study shade rides the shared `lit` sink into the mode-2 return exactly as the plan's Task 2 step B(2) designs ("producing the same `float shade` (so the shared sink lines stay verbatim and reused)") — the same path the shipped emboss already used. The "live" arm is the frozen CPU coefficient-merge reconstruction (`edgeMixedBands` → `edgeBandsRgb8`), which models the coefficient mix + k + band weights + compand and NO display shade (neither the neutral emboss nor the study surface) — it is the storage round-trip instrument, not a display-law instrument.

The surface law's own contribution to the settle is small and exactly attributable: solid pre 38.377 → final 39.168 (**+0.791** p95), while the untouched-law round scene is byte-identical pre/post (38.454 = 38.454, max 90.295 = 90.295) — G1 identity on the settled scene.

The parity the plan actually seeks ("surface law identical open-layer vs committed", RESEARCH G5) is enforced by construction and pinned in `surfaceLaw.test.ts`: both display variants are generated from ONE surface block (never drift), and the surface samples through the SAME `${reliefAt(...)}` union helper as the shipped emboss (the layer's committed-relief + aEff·layer-relief union).

Per the standing rule "measurement and reporting never change a law, bar or baseline": **no bar was altered, no optimisation was attempted, no live model was retro-fitted.** The gate defect is reported for an orchestrator/user decision (re-scope the G5 instrument to the storage settle, or accept the surface amplitude as UAT territory).

### G6 — cost: PASS

| size | bake pre → post (median) | render pre → post (median) | added display | bar | verdict |
|---|---|---|---|---|---|
| 1080² | 112 → 584 ms (+472, lazy compile) | 98 → 97.5 ms | **−0.5 ms** | 8.3 ms | PASS |
| 2K | 120 → 160.5 ms (+40.5) | 273 → 272.5 ms | **−0.5 ms** | 16.7 ms | PASS |

- 1080²: `q2-final-solid-1080` bake 1020 / render 99; repeat bake 148 / render 96. The 1020 ms bake is the first-use compile of the surface display pair + four surface gather programs; the repeat (148 ms) is the steady state.
- 2K: `q2-final-solid-2k` bake 158 / render 272; repeat bake 163 / render 273.
- The 8-way groove occlusion (8 directions × radii 3/7 px = 16 taps) is included inside the measured display delta; the harness has no separate stage timer, so the total render delta bounds it. The added display cost is within the bar at both sizes — no STOP.

### Precision verdict — R16F HELD (no target added)

| size | d1MedianUlps | d1P5 / d1P95 | d2MedianUlps | d2P5 / d2P95 | medianFilm | ulp | zeroFraction |
|---|---|---|---|---|---|---|---|
| 1080² | **39** | 1.5 / 431.25 | **26.5** | 0.6875 / 269.75 | 0.07349 | 6.1035e-5 | 0.97806 |
| 2K | **27.5** | 0.5 / 261.75 | **19.75** | 0.5 / 216.75 | 0.07349 | 6.1035e-5 | 0.97790 |

Both d1 medians are ≥ 4 ulps (bar) using the RESEARCH D normalization (|d1| = |h(x+1) − h(x−1)| / 2, |d2| = |h(x+2) − h(x−2)| / 4). The R16F relief target stands; no R32F, no second target.

## Constants and Calibration

Baked in `bristles.ts` (one source; never re-typed):

| constant | value | delivery |
|---|---|---|
| SOLID_FILM_SCALE | 10.8 | DISPLAY — interpolated into the generated surface GLSL at generation time; no display calibration uniform |
| SOLID_PAPER_DEPTH | 0.35 | DISPLAY — interpolated (the burial's support term) |
| SOLID_TOOTH_LO | 0.25 | GATHER — `uSolidToothLo` runtime uniform |
| SOLID_TOOTH_HI | 0.75 | GATHER — `uSolidToothHi` runtime uniform |

Calibration rationale: the document paper channel (RGBA8 `g`) measures ≈ 0.2..0.8 with a 0.5 mean; the procedural tooth it replaces spans 0..1 with the same 0.5 mean; the central [0.25, 0.75] band maps to the full [0, 1] ramp, preserving the mean (the mapping is clamped, so the tails saturate).

Study preset constants (ported verbatim from the running reference, renderer.js:47-145): burial `exp(−h·400)` with the 0.35 floor; `solidPaint = h·10.8·50`, `solidSurf = h·50 + tooth·0.35·6·max(exp(−h·400), 0.35)`; normal gains 1.2 (nSurf) and 1.8 (nd) with the ±2 px wide mix 0.8 and the 0.5/0.25 central-difference divisors; groove radii 3/7 px, light bias `max(0.05, 0.35 + 0.65·dot(d, ld))`, weight `bias/j`; shade `1 + 0.7·(diff − L.z)`, `*= 1 − clamp(0.07·2·occ, 0, 0.5)`, clamp [0.55, 1.45]; hue-tint exponent `1 + 0.25·chroma·3·(1 − hue)` applied below shade 1; paper tint `0.976 + 0.035·tooth` and paper shade `1 + 0.10·(shade − 1) − 0.25·occ` gated by `(1 − uFlat)`; glint `specT·0.06·0.32·covT·vec3(1, 0.98, 0.94)·(1 − uFlat)`, shine 33, on the shipped `uSpecHalf`.

## Surface Flag Semantics

- `private surfaceLaw = false`; set ONLY when `this.brush.id === 'bristle-solid'` in `beginBristles` (after `bristleContent = true`, before the dab geometry).
- `SheetSnapshot` carries `surfaceLaw: boolean`; `captureSheet` returns it, `restoreSheet` adopts it; `clear()` and `resetSheet()` drop it (exactly two drop sites, pinned).
- **Mixed-sheet acceptance (D-1):** once any bristle-solid stroke lands, the whole sheet — every render and export — uses the surface display; a sheet mixing other brushes re-lights whole. This is accepted by design; Studio UAT judges the read.
- **restore() stale-flag gap (recorded, deliberate):** `DocumentSnapshot` is NOT extended (no production consumer constructs it with the new field). Restoring a DocumentSnapshot does not reset the live `surfaceLaw`; a restored document may keep the previous sheet's surface law until `clear()`/`resetSheet()`. Deliberately out of scope per the plan; recorded here.

## Deviations from Plan

1. **[Rule 3 - instrument gap] `bf2e94162` — solid tip scene carries the response's Emboss (probe only).** The acrylic MEDIUM record pins emboss 0, so the plain tip scene deposited no R16F relief and every Q2 relief gate (surfacePrecision coverage, G2 relief movement) would have been vacuous. The solid arm now carries the preset's landing Emboss as an explicit param (one source: `brushes.ts`); the round arm stays the frozen 261203-h8x tip scene byte-identical. Files: `probe.ts`, `harness.test.ts`. Engine untouched.
2. **[Rule 1 - stale exact literal] `33e5ca1c9` — `liveSeed.test.ts` captureSheet pins.** Both exact-literal `captureSheet` return pins now include `surfaceLaw: this.surfaceLaw,` after `bristleContent: this.bristleContent,` (the interface changed; the pins' intent — pass-through sheet capture — is unchanged).
3. **[Rule 1 - impossible test anchor] `33e5ca1c9` — `surfaceLaw.test.ts` restore-slice end anchor.** The slice end anchor was a block comment stripped by `stripComments`; it now uses the code anchor `restore(s: DocumentSnapshot) {`. Intent preserved (the slice still spans exactly `restoreSheet`).
4. **[Rule 1 - stale pin scope] `56542b961` — `scattering.test.ts` sampler ban.** The pin `expectNotContains(gather, 'uPaper')` sliced the whole generator source; the surface arm legitimately declares `uPaper` (paper.g is the response tooth). The ban is now scoped to the EMITTED neutral gathers (`BRISTLE_GATHER`, `BRISTLE_GATHER_NEUTRAL`) — the shipped deposit law still samples no paper. The plan's never-edit list (emboss / featherNoise / relief / determinism pins) stayed untouched.
5. **[Rule 4 - reported, not fixed] G5 gate instrument defect.** See the G5 section: the plan's settle bar (EDGE_POLISH_P95 = 1) is calibrated to `edgePolishP95` (a different settle) and fails on its own pre-change reference. No bar, law or baseline was changed; no optimisation attempted. Decision deferred to the orchestrator/user.

Auth gates: none.

## Code review (261206-dui-REVIEW.md)

Code review ran on the 9 changed files (quick depth): 0 critical, 1 warning, 3 info.

- **WR-01 (fixed, `4ec394055`):** the surface arm ignored `uLightIntensity`, leaving the LightSettings intensity slider inert on a marked sheet. The study shade now applies the shipped delta form — `shade = clamp(1.0 + uLightIntensity * (studyShade - 1.0), 0.55, 1.45)` — with the glint and the paper occlusion scaled by the same intensity (0 = unlit, 1 = the study preset). The glint's coverage now reads the layer union (`coverRead`), so the live layer preview matches the committed sheet (IN-01). At the default intensity 1 the fix is byte-identical: `compare.mjs q2-final-solid-1080 --other q2-postfix-solid-1080` reports all 12 fields equal including `digestRelief 2348922e`; the focused 105-test set and the full 1280-test package suite stay green.
- IN-02 (accepted): the `surfaceLaw` flag survives undo of the first stroke and is absent from `DocumentSnapshot.restore()` — deliberate, mirrors `bristleContent`, recorded above.
- IN-03 (accepted): one consumer pin re-derives the implementation's own `.replace`; the content pins carry the real coverage.

## Verification Commands and Outcomes

Packages: `pnpm --filter @efxlab/efx-watercolor exec vitest run` — **48 files, 1280 passed, 8 skipped, exit 0** (emboss / featherNoise / relief / determinism / liveSeed pins green; `surfaceLaw.test.ts` 24 pins green; `harness.test.ts` 229 pins green). `pnpm --filter @efxlab/efx-watercolor build` — ESM + DTS build success, exit 0 (`dist` is gitignored; the SheetSnapshot .d.ts regenerated).

Plan verify chain, line by line:
- All ten `run.mjs` captures: exit 0 (q2-final-solid-1080, repeat, 2k, 2k-repeat, round-1080, round-2k, emboss-round, feather-round, edge-rim-solid, edge-rim-round).
- `neutral-identity`, `watercolor-50` run+compare: exit 0 each.
- The five `--other` identity compares: exit 0 each (table above).
- G3 `--differs-from` + explicit pigment assertion (primary path): exit 0. Fallback path not executed.
- G4 repeat compares (1080 and 2K): exit 0.
- G2/precision node script (digestRelief moved + positive stats + d1 ≥ 4 at both sizes): exit 0.
- **G5 node script: exit 1 — `G5: live-vs-committed settle p95 39.16799999999999 exceeds EDGE_POLISH_P95 1`.** Proven a gate instrument defect (pre-change reference 38.454 fails the same formula); bar untouched.
- G6 node script (cost table + bar): exit 0.
- Baseline cleanliness (`git status --porcelain packages/efx-watercolor/probe/medium-engine/baselines`): empty — **no committed baseline was refreshed or modified** (`run.mjs` writes /tmp/medium-engine only; no refresh is authorized by this quick).
- SUMMARY presence + `status: complete` top-level: checked after writing.

## Studio UAT — human_needed

The live Studio session is the authority:

1. Pick Solid Bristle in the acrylic group and paint a stroke on a fresh sheet — judge the study surface: the film coupled to the paper tooth, the buried support, the groove occlusion, the hue-deepened shadow, the paper tint and the glint.
2. On a sheet that already carries another brush's paint, land one Solid Bristle stroke — the whole sheet re-lights with the study surface (mixed-sheet acceptance, D-1); judge whether the re-light reads correctly.
3. Restore/adopt flow: after clearing or resetting, the surface must drop with the sheet (dry/blank sheet reads unshaded).

No dev server was run by the agent; nothing was pushed; no remote fetch was performed.

## Commits (code only — the orchestrator owns the docs commit)

- `4f8c17290` feat(261206-dui): instrument the relief digest and surface precision report
- `bf2e94162` fix(261206-dui): carry the Solid Bristle emboss in the tip scene
- `400503180` test(261206-dui): pin the study surface render
- `33e5ca1c9` feat(261206-dui): render the study surface for bristle-solid sheets
- `f420af991` feat(261206-dui): gate the Solid Bristle gather on the paper tooth
- `56542b961` test(261206-dui): scope the gather sampler ban to the neutral emissions

`commits: 6` is measured — `git rev-list --count 62f1de398b3aa93aff52d34dc96f292e3f4e96fd..56542b9612ab4db5de5dcfdc430bf98574c8124f` — from the persisted plan-head ledger, `plan_head_before` 62f1de398b3aa93aff52d34dc96f292e3f4e96fd, `plan_head_after` 56542b9612ab4db5de5dcfdc430bf98574c8124f.

## Studio UAT — FAILED (2026-12-06)

The artist ran the live Studio UAT and rejected the shipped law. Findings:

1. **Surface gating and amplitude.** The surface reads far too aggressive and ignores the
   artist's controls: Emboss 1 changes nothing (the study constants are baked), and one
   Solid Bristle stroke re-lights the whole sheet — an existing Medium stroke loses its
   shipped relief and the canvas reads as two reliefs fighting. **D-1 (whole-sheet
   re-light) is REJECTED live**, not accepted.
2. **Default tip.** The procedural `bristleTip` renders a mottled, over-embossed stroke,
   not the study's broken hair lanes. The default must produce the reference sweep.
3. **Lanes/deposit.** Without a texture pick there are no lanes; with an existing texture
   pick the lanes read as clean hard stripes, not dotted/broken deposits.

Root-cause readings (code + study measurements):

- The surface program is selected per DRAW by the sheet-sticky flag (`Engine.ts:5209`) and
  its block also shades bare paper (`solidSurf(0, tooth)` ≠ 0), so the re-light is
  document-wide by construction.
- Emboss is inert because the study block maps the high-frequency gather relief through
  `SOLID_FILM_SCALE 10.8 × 50` and clamps `shade` to [0.55, 1.45] — ±1 px slopes saturate
  the clamp at every Emboss ≥ 1 (probe d1 p95 431 ulps) — and the study gains are baked.
- The study's reference tip (measured for statistics only) is 474×910: ~7 lanes across,
  ~16 dots per column along the stroke, dot length ~8 px, 12.4 % solid coverage. The
  procedural tip is 14 straight continuous segments.
- The bundled `wc/default-*` masks are continuous lanes; `roughness 0.4` turns them into
  clean hard stripes; the gather's `broken` term does not split lanes at load 43 / dry 26.

**Corrective options selected by the artist (2026-12-06, before implementation):**

- **Gating:** per-pixel law marker (new R8 target written only by bristle-solid; the display
  blends the shipped and study shadings per texel; mixed sheets keep each stroke's law).
- **Amplitude:** the existing Emboss row drives the study surface (0 = none, 2 = the study
  preset, 5 = strong); the clamp softens and the paper term follows the same gain.
- **Default tip:** a generated, deterministic 512×512 mask from the study's clump statistics
  (never the reference asset), bundled as `wc/default-bristle-solid`, default `textureId`
  with `tipStrokeAnchored` (the frozen 261203-h8x stroke-space sampling).
- **Lane character:** the mask carries the dots (measured duty/pitch/jitter + roughness carve).

This quick remains OPEN / NOT DONE until the corrective quick passes its Studio UAT.
