---
phase: 261206-dui
verified: 2026-12-06T10:24:18Z
status: human_needed
score: 7/7 must-haves verified
covered_files:
  - .planning/quick/261206-dui-v2-2-0-in-milestone-solid-bristle-q2-rel/261206-dui-PLAN.md
  - .planning/quick/261206-dui-v2-2-0-in-milestone-solid-bristle-q2-rel/261206-dui-SUMMARY.md
  - packages/efx-watercolor/probe/medium-engine/compare.mjs
  - packages/efx-watercolor/probe/medium-engine/harness.test.ts
  - packages/efx-watercolor/probe/medium-engine/probe.ts
  - packages/efx-watercolor/src/playground/Engine.ts
  - packages/efx-watercolor/src/playground/bristles.ts
  - packages/efx-watercolor/src/playground/liveSeed.test.ts
  - packages/efx-watercolor/src/playground/scattering.test.ts
  - packages/efx-watercolor/src/playground/shaders.ts
  - packages/efx-watercolor/src/playground/surfaceLaw.test.ts
covered_digest: "v4:sha256:02ccf172829e533daf9bcf7f6832671fa355352d4937422a88c66c5a211cf7fc"
behavior_unverified: 0
overrides_applied: 0
human_verification:
  - test: "Studio UAT — pick Solid Bristle, paint a stroke on a sheet, and judge the study surface: film coupled to the paper tooth, the wide-mixed relief normals, the groove shading, the hue-tinted shade, paper tint and glint."
    expected: "The sheet reads as the spike-012 study surface: a dry, tooth-bound relief response on top of the solid bristle deposit; no regression of the solid deposit itself."
    why_human: "Visual quality of a paint surface is judgment; the automated gates prove the response moved and differs but cannot judge the read. The plan records Studio UAT as the authority (truth 7)."
  - test: "Studio UAT — paint Solid Bristle on a sheet that already carries another brush, then paint another brush on a fresh sheet."
    expected: "Once a bristle-solid stroke lands, the whole sheet re-lights under the surface law (accepted D-1); sheets without a bristle-solid stroke keep the shipped look."
    why_human: "The mixed-sheet re-light is an accepted whole-sheet behavior whose acceptability is a visual judgment; code pins prove the flag semantics, not the read."
  - test: "Studio UAT — on a bristle-solid-marked sheet, drag the LightSettings intensity to 0 and back up (WR-01 fix 4ec394055)."
    expected: "At intensity 0 the surface goes unlit with the rest of the sheet; intermediate intensities scale the study shade, paper occlusion and glint. At the default intensity 1 the rendering is byte-identical to before the fix (proven by the 12/12 --other compare)."
    why_human: "Only the intensity-1 identity is automated; the non-default intensity response is a live visual behavior."
---

# Phase 261206-dui: Solid Bristle Q2 — study relief surface Verification Report

**Phase Goal:** the Solid Bristle response renders the spike-012 study's relief system (film coupled to the paper tooth + the rich surface pass) gated to the response; existing brushes keep the shipped relief bytes and the raw relief digest; the 261203-h8x tip sampling is frozen in this quick.
**Verified:** 2026-12-06T10:24:18Z
**Status:** human_needed
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | Existing brushes stay byte-identical (D-2): neutral-identity and watercolor-50 match their committed baselines, and the round bristle-tip, emboss-smooth and feather-noise post-change captures equal their pre-change captures field for field AND on digestRelief; the gather gate is brush-strict and the display surface sheet-gated, so existing-brush sheets evaluate neither. | VERIFIED | Five `--other` same-session compares PASS, exit 0, all fields + all five digests equal: q2-final-round-1080 vs q2pre-bristle-tip-round (`871d1106/c31898cd/7c912a04/041689d2/9ee817c5`), q2-final-round-2k vs q2pre-bristle-tip-round-2k, q2-final-emboss-round vs q2pre-emboss-smooth, q2-final-feather-round vs q2pre-feather-noise, q2-final-edge-rim-round vs q2pre-edge-rim-round. `compare.mjs neutral-identity` PASS (12/12, pigment `13b8af1d`), `compare.mjs watercolor-50` PASS (12/12, pigment `432f3a3f`). Baselines directory git-clean (no refresh). Independently proven by a jiti byte-comparison against the plan-head tree: displayFS (30014 chars), displayLayerFS (37340), BRISTLE_GATHER (46017), BRISTLE_GATHER_NEUTRAL (37060) and all four extended consumers are byte-identical. |
| 2 | A sheet whose first bristle-solid stroke lands renders the study surface (D-1, D-3): the solid capture differs from its pre-change emboss rendering on paper/transparent/white AND on digestPigment, its digestRelief differs from pre, and surfacePrecision reports positive coverage and relief statistics at 1080² and 2K. | VERIFIED | `compare.mjs q2-final-solid-1080 --differs-from q2pre-bristle-tip-solid` PASS (paper `5c5a1471→fad66d42`, transparent `2c941b88→0b929dd0`, white `c27d39a7→d6c3e953`); explicit digestPigment differs (`e1f4ecb7` vs pre `c0f1160d`). digestRelief moved: `7a970ee9→2348922e` at 1080², `b4b92ab7→f04df83f` at 2K. surfacePrecision positive at both sizes: 25587 / 92691 covered texels, reliefCoverage 0.0219 / 0.0221, reliefPeak 0.1031, reliefMean 0.001423 / 0.001430. |
| 3 | The surface flag is sheet-sticky like bristleContent: set only by a bristle-solid stroke's first dab, carried by SheetSnapshot through captureSheet/restoreSheet, dropped by clear()/resetSheet(); a mixed sheet re-lights whole (accepted, D-1); DocumentSnapshot is deliberately untouched and the restore() stale-flag gap is recorded. | VERIFIED | Code sites: `Engine.ts:4126` set in beginBristles under `this.brush.id === 'bristle-solid'`; `SheetSnapshot.surfaceLaw` at 272-286; `captureSheet` returns it at 1696; `restoreSheet` assigns at 1714; `clear()` at 2749 and `resetSheet()` at 2778 drop it; DocumentSnapshot (296-302) deliberately lacks it and the gap is recorded in the SUMMARY (accepted D-1, IN-02). Set-not-for-others is behaviorally exercised: the solid captures render the surface while all five existing-brush captures are byte-identical (row 1). Pinned by surfaceLaw.test.ts (1 set, 2 drops, capture/restore). No test file other than stale-pin updates needed edits. |
| 4 | Precision is ruled (D-2): R16F holds at 1080² and 2K — surfacePrecision.d1MedianUlps >= 4 at both sizes with the exact RESEARCH-D normalization (d1 = |h(x+1)−h(x−1)|/2, d2 = |h(x+2)−h(x−2)|/4) — or the plan STOPS with numbers and adds no second target. | VERIFIED | d1MedianUlps 39 at 1080² and 27.5 at 2K (bar 4); d2MedianUlps 26.5 / 19.75; medianFilm 0.07349 and ulp 6.1035e-5 at both sizes; zeroFraction 0.97806 / 0.97790. No R32F target added (git diff of the relief target shows only the display/gather changes; no target writer touched). The /2 and /4 divisors are pinned in harness.test.ts so the statistic cannot drift from the bar. |
| 5 | The surface law is deterministic and parity-clean: a repeat solid render is digest-identical (G4), and the edge-rim solid live-vs-committed settle stays within EDGE_POLISH_P95 = 1 (G5). | VERIFIED (G5 re-scope recorded below) | G4: `q2-final-solid-1080 --other q2-final-solid-repeat` and `q2-final-solid-2k --other q2-final-solid-2k-repeat` both equal on all 12 fields + all five digests (relief `2348922e` / `f04df83f` both sides). G5: the plan's literal bar is NOT measurable by the authored instrument — the pre-change control fails the same formula — so the parity truth is judged on its construction and pin evidence, per the orchestrated re-scope instruction: both display variants are generated from ONE surface block (displaySource(layer, surface), shaders.ts:2816-3310) and the surface samples the SAME `${reliefAt(...)}` union helper as the shipped emboss, pinned in surfaceLaw.test.ts (one source, shared study block, shared sink). The instrument defect is recorded in full below. |
| 6 | Cost is measured and within the bar (D-6): bakeMs/renderMs deltas at 1080² and 2K with the 8-way occlusion (16 taps) included; added display draw <= 8.3 ms at 1080² and <= 16.7 ms at 2K. | VERIFIED | Render medians 98→97.5 ms at 1080² and 273→272.5 ms at 2K: added display cost −0.5 ms at both sizes (within 8.3 / 16.7 ms). First-use bake 1020 ms at 1080² is the lazy compile of the surface display pair + four surface gather programs (repeat 148 ms steady state); 2K bake 158 / repeat 163 ms. The 16-tap occlusion sits inside the measured display delta; the harness has no separate stage timer, so the total render delta bounds it. No optimisation attempted, no STOP. |
| 7 | Studio UAT is recorded human_needed: the artist picks Solid Bristle, paints, and judges the study surface and the mixed-sheet re-light — the live session is the authority; the agent runs no dev server and pushes nothing. | VERIFIED (as recorded) | SUMMARY.md carries the Studio UAT row `human_needed` with the study-surface read and the mixed-sheet re-light; no dev server was run and nothing was pushed during this quick (verified via git status: only SUMMARY.md and REVIEW.md untracked at verification start). The live judgment itself is the human item below. |

**Score:** 7/7 truths verified (0 present, behavior-unverified)

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `packages/efx-watercolor/src/playground/shaders.ts` | generated display surface variants + surface gather | VERIFIED | `displaySource(layer, surface=false)` at 2816; surface block 2907-3058 (study-lite film, ±1/±2 px relief normals via `${reliefAt(...)}`, 8-direction groove occlusion, hue tint, paper tint, Blinn glint with intensity + coverRead); exports at 3287-3310 (`displaySurfaceFS`, `displaySurfaceLayerFS`); four surface consumers at 3350-3365 each via ONE `.replace(BRISTLE_GATHER, () => BRISTLE_GATHER_SURFACE)`; `BRISTLE_GATHER_SURFACE` export at 1800; neutral arm byte-identical (row 1). |
| `packages/efx-watercolor/src/playground/Engine.ts` | sheet-sticky flag + program selection + gather binding | VERIFIED | Flag field 813; set only at 4126; SheetSnapshot 272-286 / capture 1696 / restore 1714; drops at 2749, 2778; lazy `surfacePrograms` at 694 and `??=` selection in drawDisplay at 5206-5215; brush-strict `gatherSurface ??=` at 4362-4369; `bindGather` unit 11 + tooth uniforms at 4504-4510. |
| `packages/efx-watercolor/src/playground/bristles.ts` | calibration constants, one source | VERIFIED | `SOLID_FILM_SCALE = 10.8`, `SOLID_PAPER_DEPTH = 0.35`, `SOLID_TOOTH_LO = 0.25`, `SOLID_TOOTH_HI = 0.75` (255-285); imported by shaders.ts (line 5, compile-time) and Engine.ts (runtime uniforms). |
| `packages/efx-watercolor/src/playground/surfaceLaw.test.ts` | new pin file | VERIFIED | New file, 551 lines, 24 pins: neutral purity (5 relief taps, 2 normalize, 6 `: '';` fallbacks), study tokens, one-source shared chunks, sampler parity (ten shipped samplers, no uSolid uniform on display), flag plumbing, lazy compile, calibration constants, gather single-line permutation + four surface consumers, brush-strict gather + unit 11. Green in the suite run. |
| `packages/efx-watercolor/probe/medium-engine/probe.ts` | digestRelief, surfacePrecision, edgeRimScript operand | VERIFIED | `digestRelief` at 7416 (FNV-1a over full-sheet `readHalf`, 8 hex); `surfacePrecisionReport` at 7434 (d1 /2, d2 /4, ulp = 2^(floor(log2(medianFilm))−10), emit-trigger at 10739-10742: bristle-tip x bristle-solid only); `edgeRimScript(brushId = 'bristle-round')` at 6129. |
| `packages/efx-watercolor/probe/medium-engine/compare.mjs` | additive digestRelief compare | VERIFIED | 3543-3565: `--other` mode only, both strings present only, outside FIELDS, durations never compared. |
| `.planning/quick/261206-dui-v2-2-0-in-milestone-solid-bristle-q2-rel/261206-dui-SUMMARY.md` | complete with full gate matrix + UAT human_needed | VERIFIED | Exists; status: complete; records G1-G6 measured numbers, the G5 instrument-defect verdict, deviations, WR-01 fix, Studio UAT human_needed. |

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|----|--------|---------|
| `Engine.ts` beginBristles | surface display selection in drawDisplay | flag set only for 'bristle-solid', rides SheetSnapshot, picks lazy surface programs independent of the `target === null` layerLive path | WIRED | 4126 sets; 1696/1714 carry; 5206-5215 selects `surfaceLayer` when layerLive else `surface`. |
| `shaders.ts` surface consumers | `Engine.ts` gather selection | `BRISTLE_GATHER_SURFACE` + four replace consumers; brush-strict `gatherProgram` | WIRED | Consumers 3350-3365; `gatherSurface ??=` returned only when `this.brush.id === 'bristle-solid'` (4362-4369). |
| `bristles.ts` constants | `shaders.ts` + `Engine.ts` | one calibration-delivery rule: display constants interpolated at generation, gather constants as uniforms | WIRED | Import at shaders.ts:5 into surfaceHelpers `${SOLID_FILM_SCALE}` / `${SOLID_PAPER_DEPTH}`; Engine binds `uSolidToothLo/Hi` from SOLID_TOOTH_LO/HI (4504-4510); display programs declare no calibration uniform (pinned in surfaceLaw.test.ts). |
| `probe.ts` digestRelief | `compare.mjs` | additive `--other` compare, outside FIELDS | WIRED | Producer 7416; consumer 3543-3565 (both-side presence only). |
| `Engine.ts` bindGather | gather programs | `uPaper` on free unit 11 + unconditional tooth uniforms | WIRED | `g.bindTex(11, this.paper.tex[0]!)`, `uniform1f(uSolidToothLo/Hi)`; neutral programs do not declare them (missing locations are null no-ops). |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
|----------|---------------|--------|--------------------|--------|
| `displaySurfaceFS` / `displaySurfaceLayerFS` | `shade`, `col` | surface block samples `${reliefAt(union)}` (committed + aEff layer relief) and `texture(uPaper, css/uSheet).g` | Yes — digestRelief moved `7a970ee9→2348922e` (1080²) / `b4b92ab7→f04df83f` (2K); surfacePrecision positive; G3 differs on paper/transparent/white/pigment | FLOWING |
| `BRISTLE_GATHER_SURFACE` | `height` (tooth band) | `texture(uPaper, css / uSheet).g` remapped through `uSolidToothLo/Hi` | Yes — G2 relief movement and precision statistics at both sizes | FLOWING |
| surface variant selection | `surfaceLaw` | set by a bristle-solid stroke's first dab | Yes — solid captures render the surface; five existing-brush captures are byte-identical | FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| G1 existing-brush identity | `compare.mjs <final> --other <q2pre>` x5; `compare.mjs neutral-identity`; `compare.mjs watercolor-50` | exit 0 each; all 12 fields + five digests equal; baselines PASS without refresh | PASS |
| G2 response relief moved + precision | node check over the solid captures (pre vs final) | digestRelief moved at both sizes; d1MedianUlps 39 / 27.5 >= 4; positive coverage | PASS |
| G3 study surface differs | `compare.mjs q2-final-solid-1080 --differs-from q2pre-bristle-tip-solid` + explicit digestPigment compare | PASS paper/transparent/white; pigment `e1f4ecb7` vs `c0f1160d` differs | PASS |
| G4 determinism | `compare.mjs q2-final-solid-1080 --other q2-final-solid-repeat`; same at 2K | 12/12 fields + five digests equal at both sizes | PASS |
| G5 live-vs-committed settle (plan instrument) | plan formula (p95 |committed−live| x255, bar EDGE_POLISH_P95=1) on the four edge-rim captures | q2pre-edge-rim-round 38.454, q2-final-edge-rim-round 38.454, q2pre-edge-rim-solid 38.377, q2-final-edge-rim-solid 39.168 — the pre-change control fails the same bar | INSTRUMENT DEFECT (re-scoped; see G5 Re-Scope) |
| G6 cost | bake/render medians from the captures | added display −0.5 ms at 1080² and 2K (bars 8.3 / 16.7 ms); 16-tap occlusion included in the delta | PASS |
| WR-01 postfix identity | `compare.mjs q2-final-solid-1080 --other q2-postfix-solid-1080` | all 12 fields equal incl. digestRelief `2348922e` | PASS |
| Unit suite | `pnpm --filter @efxlab/efx-watercolor test` (vitest run) | 48 files, 1280 passed, 8 skipped, exit 0 — including the 24 surfaceLaw pins | PASS |

### Probe Execution

| Probe | Command | Result | Status |
|-------|---------|--------|--------|
| medium-engine compare (the phase's declared probe consumer) | `node packages/efx-watercolor/probe/medium-engine/compare.mjs <captureA> --other <captureB>` and the `--differs-from` variants above | Every gate compare re-executed read-only against the recorded captures: exit 0 for all identity/differ/determinism checks; exit 1 only for the G5 plan-bar instrument (proven defective by its own pre-change control) | PASS (re-scoped) |

No conventional `scripts/*/tests/probe-*.sh` probes exist in this repository; the medium-engine harness (`packages/efx-watercolor/probe/medium-engine/{probe.ts,run.mjs,compare.mjs}`) is the phase's probe instrument. `run.mjs` capture regeneration was not re-run (it drives headless Chrome and writes /tmp captures); the recorded captures in `/tmp/medium-engine` were cross-checked against the SUMMARY values, and every cross-capture comparison was re-executed.

### G5 Re-Scope (recorded)

The plan authored G5 as "edge-rim solid live-vs-committed settle within `EDGE_POLISH_P95 = 1`". Measured with the plan's exact formula, the gate fails — but its own pre-change, instrument-only control `q2pre-edge-rim-round` fails identically at 38.454 > 1, before any engine change existed. The bar of 1/255 belongs to a different instrument (`edgePolishP95`, the edge-layer scenario's coefficient round-trip settle, compare.mjs:1622), not to the rim-profile display settle: the committed arm is the mode-2 transparent export rendered through the display program (display shading included), while the live arm is the frozen CPU coefficient-merge reconstruction (no display shade). The instrument therefore measures the display law itself, not a live/committed divergence of it.

The truth G5 was authored around — surface law identical open-layer vs committed — holds by construction and is pinned: both display variants are generated from ONE surface block (shaders.ts `displaySource(layer, surface)`), never drift apart, and the surface samples through the SAME `${reliefAt(...)}` union helper as the shipped emboss; surfaceLaw.test.ts pins the one source, shared study block, shared sink, and the four single-replace consumers. The surface law's own settle contribution is exactly attributable: solid pre 38.377 → final 39.168 (+0.791 p95), while the untouched-law round scene is byte-identical pre/post (G1 on the settled scene). No bar, law, or baseline was changed and no optimisation was attempted — per the standing measurement rule. This is recorded as a plan-level gate instrument defect, not a code failure.

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|-------------|-------------|--------|----------|
| 261206-dui | 261206-dui-PLAN.md | Solid Bristle Q2: response sheet renders the study relief surface, gated; existing brushes keep shipped relief bytes and digest; tip frozen; precision + cost decided by measurement; Studio UAT | SATISFIED (automated) — UAT pending | Rows 1-7 above; no tip-named file touched (verified: `git log --name-only` over the six commits touches exactly the nine claimed files); baselines untouched. |

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| — | — | None | — | Debt-marker scan (TBD/FIXME/XXX/HACK/PLACEHOLDER) across all nine modified files: clean. No stubs: the surface generator emits real GLSL (32385 / 40674 char variant sources), all four consumers wired, gather bindings real, lazy compile exercised by the measured first-use bake. DEVIATIONS RECORDED (not anti-patterns): `bf2e94162` carries the preset landing Emboss on the solid tip scene (probe-only; without it the relief gates would be vacuous — the round arm stays byte-identical); liveSeed.test.ts / scattering.test.ts / harness.test.ts edits are stale-pin updates to shipped literals, never code reverted to a pin. IN-02 (undo/restore stale-flag) is a deliberate, plan-accepted D-1 gap, pinned; IN-01 fixed via `coverRead`; IN-03 tautological consumer pin accepted (content pins at 454/491-492 carry the coverage). |

### Human Verification Required

#### 1. Studio UAT — the study surface read for Solid Bristle

**Test:** In Studio, pick Solid Bristle, paint a stroke on a sheet, and judge the surface: film coupled to the paper tooth, wide-mixed relief normals, groove shading, hue-tinted shade, paper tint, glint.
**Expected:** The sheet reads as the spike-012 study surface — a dry, tooth-bound relief response over the solid deposit — with no regression of the deposit itself.
**Why human:** Visual quality is judgment; the automated gates prove the response moved and differs, not that it reads well. The plan names the Studio session the authority (truth 7).

#### 2. Studio UAT — the mixed-sheet re-light

**Test:** Paint Solid Bristle on a sheet that already carries another brush; also paint another brush on a fresh sheet.
**Expected:** A sheet with a bristle-solid stroke re-lights whole under the surface law (accepted D-1); sheets without one keep the shipped look (already proven byte-identical mechanically).
**Why human:** The acceptability of the whole-sheet re-light is a visual judgment; code pins prove the flag semantics, not the read.

#### 3. Studio UAT — LightSettings intensity on a marked sheet (WR-01 postfix)

**Test:** On a bristle-solid-marked sheet, drag the LightSettings intensity to 0 and back up.
**Expected:** At intensity 0 the surface goes unlit with the rest of the sheet; intermediate intensities scale the study shade, occlusion and glint. At default intensity 1 the render is byte-identical to pre-fix (proven 12/12 on all fields including digestRelief `2348922e`).
**Why human:** Only the intensity-1 identity is automated; the non-default intensity response is live visual behavior.

### Gaps Summary

No automated gaps. All seven must-have truths verified; all seven artifacts present, substantive, wired and data-flowing; all five key links wired; the full test suite green (48 files / 1280 passed / 8 skipped); the working tree carried only the SUMMARY and REVIEW at verification start; no baseline refreshed; no tip file touched; the 261203-h8x tip sampling is frozen.

Two recorded non-gap items: (a) the plan's G5 gate instrument is defective and re-scoped to the construction+pin evidence (pre-change control fails the same bar; see G5 Re-Scope); (b) the D-1 stale-flag gaps on undo and DocumentSnapshot.restore() are deliberate and recorded in the SUMMARY (IN-02). Status is human_needed pending the three Studio UAT checks above.

---

_Verified: 2026-12-06T10:24:18Z_
_Verifier: Claude (gsd-verifier)_
