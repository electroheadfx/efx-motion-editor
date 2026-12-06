---
phase: 261206-bz1
plan: 01
subsystem: painting
tags:
  - efx-watercolor
  - brushes
  - acrylic
  - bristle
  - medium-engine
  - probe-harness
  - tip-law
  - bundled-mask

# Dependency graph
requires:
  - phase: 261203-h8x
    provides: stroke-anchored textured-bristle tip law (frozen; L=150, tip-only stroke frame) and its tip-law bar set
provides:
  - Solid Bristle response row ('bristle-solid', 16-key landing bag, procedural bristleTip) selectable in Studio's acrylic group
  - tip-law probe cell operands (--brush/--texture) with label-derived collision-safe gate names
  - bundled wc/ mask plumbing through run.mjs / probe.ts (manifest -> base64 pageQuery -> registerMask)
  - measured BEAD-GONE / CONTINUITY / ACROSS tables for bristle-solid on probe/tip-ab and wc/default-wootha-050 vs bristle-round controls
affects: [solids, acrylic response defaults, Studio brush menu, probe harness]

# Actuals (#2632) — pairs with the plan's `estimate` (35000 tokens / 3 tasks; no commit count estimated).
# Same estimateTokens scale (chars/4 over the realized diff), never a harness token count.
actuals:
  tokens: 11562
  tasks: 3
  commits: 3
  plan_head_before: 49b45b9ad1ec4b200732ffb4a5c47a69f7f323ec
  plan_head_after: 53bbddce093ce24cf7b15464e1c6a8dd11549a0c

# Tech tracking
tech-stack:
  added: []
  patterns:
    - label-derived probe gate names (`<label>-<suffix>`) so a moved cell can never collide with fixed committed gate names
    - manifest-resolved bundled mask bytes ridden through the page query (tipMaskId + tipMaskB64) and registered fail-closed
    - non-default cells use their live off capture as the shipped arm (BAR-SHIPPED-DEFECT printed n/a)

key-files:
  created: []
  modified:
    - packages/efx-watercolor/src/playground/brushes.ts
    - packages/efx-watercolor/src/playground/brushes.test.ts
    - packages/efx-watercolor/src/playground/dryMedia.test.ts
    - packages/efx-watercolor/probe/medium-engine/tipLaw.mjs
    - packages/efx-watercolor/probe/medium-engine/run.mjs
    - packages/efx-watercolor/probe/medium-engine/probe.ts
    - packages/efx-watercolor/probe/medium-engine/harness.test.ts
    - packages/efx-watercolor/probe/medium-engine/compare.mjs
    - app/src/components/physic-paint/view/aquarellePresetSelection.test.ts
    - app/src/components/physic-paint/view/PhysicsPaintBrushMenu.test.ts
    - app/src/components/physic-paint/view/brushGroups.test.ts
    - app/src/components/physic-paint/view/aquarelleBrushDefaults.test.ts
    - app/src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts

key-decisions:
  - "bristle-solid appends BETWEEN bristle-fiber-soft and Pen 1B; Pen stays last and bristle-round stays the acrylic group's first preset (D-03)."
  - "The landing bag is the spike-012 MAGENTA_BRISTLES study panel mapped 1:1 (size 120, load 43, dry 26, feather noise 86); no colour port — the response paints the artist's selected pigment; procedural bristleTip, no new pass/clump law (D-01)."
  - "Task 2 is additive harness work with byte-identical defaults: fixed tip-law-* gate names on the default cell, label-derived names only when --brush/--texture move the cell."
  - "compare.mjs learns the bundled wc/ namespace: a bundled capture must resolve (tipMix 1); a fallback there is a plumbing failure, never a valid outcome."
  - "The probe's bristle-tip scene pins the bag through explicit params, so bristle-solid and bristle-round render digest-identically there; the row's differentiator (its landing bag) is pinned in tests and judged in Studio UAT."

patterns-established:
  - "Moved probe cells: defaults byte-identical, names derived from the required --sweep label, live off capture as the shipped arm."
  - "Bundled app masks travel as base64 through the explicit pageQuery enumeration and register through the shipped fail-closed registerMask; both sides enforce exactly 262144 bytes."

requirements-completed: [261206-bz1]

# Coverage metadata (#1602)
coverage:
  - id: D1
    description: "Solid Bristle is selectable in Studio's acrylic group between Fiber soft and Pen 1B with the spike-012 landing bag (size 120, load 43, dry 26, feather noise 86, procedural tip)."
    requirement: "261206-bz1"
    verification:
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/brushes.test.ts (classic table, ids, bags, texture binding)"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/view/aquarelleBrushDefaults.test.ts (landing bag translate)"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/view/aquarellePresetSelection.test.ts, PhysicsPaintBrushMenu.test.ts, brushGroups.test.ts, AquarelleGlobalsPanel.test.ts, dryMedia.test.ts"
        status: pass
    human_judgment: true
    rationale: "Selectability is automated, but the painted look (broken hair lanes, dry edge) needs the artist's live Studio judgment; the agent does not run the dev server."
  - id: D2
    description: "The tip-law probe drives bristle-solid on probe/tip-ab and on bundled wc/default-wootha-050 with collision-safe gate names, and the bundled mask provably reaches the page (tipTextureId echo, tipMix 1, tipNote null)."
    requirement: "261206-bz1"
    verification:
      - kind: integration
        ref: "pnpm --filter @efxlab/efx-watercolor exec vitest run probe/medium-engine/harness.test.ts (224 tests)"
        status: pass
      - kind: other
        ref: "run.mjs q1-plumbing-check + compare.mjs --other q1-plumbing-repeat (12/12 fields equal) + tipMix/tipNote/tipStrokeAnchored assertion"
        status: pass
    human_judgment: false
  - id: D3
    description: "No regression on the frozen paths: identity gates, default tip-law sweep and per-stroke determinism are byte-identical; bristle-solid fails no bar its bristle-round control passes."
    requirement: "261206-bz1"
    verification:
      - kind: other
        ref: "neutral-identity / watercolor-50 compares vs committed baselines (exit 0)"
        status: pass
      - kind: other
        ref: "tipLaw.mjs --sweep q1-post vs /tmp/q1-pre-default.exit (both exit 1; logs identical after line 1; 11 captures digest-equal)"
        status: pass
      - kind: other
        ref: "solid-vs-control failing-set subset on q1-solid-tipab and q1-solid-bundled (identical sets)"
        status: pass
      - kind: other
        ref: "three same-session determinism compares (12/12 fields equal)"
        status: pass
    human_judgment: false

# Metrics
duration: 22min
completed: 2026-12-06
status: complete
---

# Quick 261206-bz1: Solid Bristle Q1 (tip tracer) Summary

**Solid Bristle landed as a selectable acrylic response with its spike-012 landing bag and procedural bristle tip; the tip-law probe now drives any cell (--brush/--texture) with collision-safe gate names, the bundled wc/default-wootha-050 mask provably reaches the page (tipTextureId echo, tipMix 1, tipNote null), and every frozen path stayed byte-identical.**

## Performance

- **Duration:** ~22 min
- **Started:** 2026-12-06T09:11:12+01:00 (plan commit)
- **Completed:** 2026-12-06T09:32:56Z
- **Tasks:** 3
- **Files modified:** 13 (8 app/engine test files, 1 engine source, 4 probe-harness files)

## Accomplishments

- `bristle-solid` response row inserted between `bristle-fiber-soft` and `pen` in `BRUSH_PRESETS` + `BRISTLE_RESPONSE_IDS` + `ACRYLIC_RESPONSE_PHYSICS`, with the 16-key landing bag (size 120, opacity 100, grain 35, load 43, pickup 50, edgeBlur 0, edgeBlurFalloff 50, dry 26, featherNoise 86, featherFalloff 100, fiberWarp 50, fiberLine/Cell/Value 0, emboss 2, textureId null) and `tip: bristleTip`. All seven test files pin the row and the counts (19 ids, [11, 8] group counts, 8 medium rows).
- The tip-law probe gained `--brush`/`--texture` cell operands with byte-identical defaults, a `tip-law` label collision guard, label-derived gate names, and `tipMix === 1` / `tipNote === null` assertions on every textured cell.
- The bundled-mask arm: run.mjs resolves `wc/` ids through `app/src/assets/brush-tips/manifest.json`, enforces exactly 262144 bytes, and forwards the bytes as `tipMaskId`/`tipMaskB64`; probe.ts decodes them and registers through the shipped fail-closed `registerMask` before the first stroke.
- Zero regression on the frozen paths: identity gates, the default tip-law sweep, and per-stroke determinism were proven digest-for-digest.

## Gate Matrix (Task 3)

Exact commands and exit codes (executed from the repo root):

| Check | Command | Exit | Reading |
|---|---|---|---|
| Package build (dist for app tests, after src edit) | `pnpm --filter @efxlab/efx-watercolor build` | 0 | ESM + DTS build success |
| Engine suite | `pnpm --filter @efxlab/efx-watercolor exec vitest run` | **0** | 47 files, 1251 passed, 8 skipped (1259) |
| App suite (declared pre-existing failures) | `pnpm --filter efx-motion-editor exec vitest run --reporter=json --outputFile=/tmp/q1-app-suite.json` | **1** (asserted) | 2474 suites / 10,336 tests; failures = exactly 4 files / 5 tests (asserted via JSON) |
| App typecheck | `pnpm --filter efx-motion-editor exec tsc --noEmit` | 0 | — |
| Engine typecheck | `pnpm --filter @efxlab/efx-watercolor exec tsc --noEmit` | 0 | — |
| neutral-identity run | `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate neutral-identity` | 0 | — |
| neutral-identity compare | `node packages/efx-watercolor/probe/medium-engine/compare.mjs neutral-identity` | **0** | 12/12 fields equal |
| watercolor-50 run | `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate watercolor-50 --scenario watercolor-50 --size 1080` | 0 | — |
| watercolor-50 compare | `node packages/efx-watercolor/probe/medium-engine/compare.mjs watercolor-50` | **0** | 12/12 fields equal |

### Pre-existing app failures (asserted exact — never a pass signal)

1. `app/src/components/physic-paint/performance/studioScriptSnapshotCodec.test.ts` — "names a retired AQTL body instead of reporting watercolor corruption (WR-12)" (1 test)
2. `app/src/components/physic-paint/snapshot/studioScriptSnapshotController.test.ts` — "AQTL_RETIRED: retires inner AQTL versions 1-2 and accepts v3 and the current version" + "restores a genuine v3 body and leaves the save path open" (2 tests)
3. `app/src/components/physic-paint/view/aquarelleBrushDefaults.test.ts` — "the Pen bag lands the pen values and its colour through the registered sink" (1 test)
4. `app/src/components/physic-paint/view/brushGroupMedium.test.ts` — "a cross-group pick of Pen lands the acrylic record then the Pen bag" (1 test)

### Identity digests (byte-for-byte vs the committed/pre-change references)

| Gate | digestPaper | digestTransparent | digestWhite | digestPigment |
|---|---|---|---|---|
| neutral-identity | d2bd637a | 291d4a11 | 6ba88334 | 13b8af1d |
| watercolor-50 | 2b4a86d7 | 7f56e401 | bc74be59 | 432f3a3f |
| tip-law-off-textured | f69b420b | a0d30295 | 031b4ac5 | de9827d4 |
| tip-law-off-plain | 6169ec16 | 08e6801b | fc0bfee3 | c9cbcb7e |

No baseline was refreshed; every compare ran against the committed files.

## Default Sweep Byte-Identity (frozen seam 2)

- Pre-change reference: `/tmp/q1-pre-default.exit` = **1** (declared h8x sparse-mask state); 11 captures in `/tmp/q1-pre-baseline/`.
- Post change: `node packages/efx-watercolor/probe/medium-engine/tipLaw.mjs --sweep q1-post` → `/tmp/q1-post-default.exit` = **1**, EQUAL to the reference status.
- `diff` of the two logs after stripping line 1 (the banner label): **EMPTY**.
- 11 compares `compare.mjs tip-law-<gate> --other q1pre-tip-law-<gate>`: **10 exit 0 (12/12 fields equal)**; `tip-law-on-s1024` exits 1 with **0 differing fields** — only the pre-existing scenario invariant "tipBands 0 is not a positive band count" trips on the declared s1024 collapse, and the identical reading exists in the pre-change artifact. The sweep's own failure set already declares that collapse ("s1024: tip-law-on-s1024 tipBands 0", "tipAcrossDuty 0.00"). No bar, law or baseline was changed.

Declared h8x failure set (identical pre and post, 10 failures; all other bars pass):

- behavior: on median 0 px < committed baseline's 2 px; on max 0 px < 3 px
- s64: on median 0 px < live off's 1 px; on max 0 px < 1 px
- s256: on median 0 px < live off's 3 px; on max 0 px < 4 px
- s1024: on median 0 px < live off's 17 px; on max 0 px < 48 px
- s1024: tipBands 0 (anchored across profile collapsed); tipAcrossDuty 0.00 (painted nothing)
- BAR-SHIPPED-DEFECT, BAR-BEAD-GONE, BAR-REPLAY, BAR-IDENTITY: pass. BAR-TIP-PERIOD: UNOBSERVABLE at every cell (window < 2·L·halfW).

## New-Brush Bars (Task 3, Step 4)

Each target is compared against a bristle-round control on the SAME texture. In both pairs the solid captures are **digest-for-digest identical to the control** (all 22 captures; the brush echo is the only differing field), so the control rows below print the same numbers and are not repeated.

### Target A — bristle-solid + probe/tip-ab (control: bristle-round + probe/tip-ab)

| Cell | shipped off: bands / duty / runs / top / bead | anchored on: bands / duty / runs / top / bead | ACROSS ratio |
|---|---|---|---|
| behavior | 9 / 28.84 / 2/3 / 48 px @ 0.8222 / 0.8222 | 4 / 7.94 / 0/0 / 0 @ 0.0000 / 0.0000 | −72.5 % |
| s64 | 2 / 1.38 / 1/1 / 12 px @ 0.7081 / 0.7081 | 3 / 0.68 / 0/0 / 0 @ 0.0000 / 0.0000 | −50.7 % |
| s256 | 7 / 73.56 / 3/4 / 20 px @ 0.9014 / 0.8880 | 4 / 10.03 / 0/0 / 0 @ 0.0000 / 0.0000 | −86.4 % |
| s1024 | 1 / 114.56 / 17/48 / 3 px @ 0.5737 / 0.5580 | 0 / 0.00 / 0/0 / 0 @ 0.0000 / 0.0000 | −100.0 % |

- Failures: the same 10 as the default sparse-mask state (normalized failing keys identical between solid and control). Solid's failing set is a subset (equal) of the control's — no solid-only failure.
- `BAR-SHIPPED-DEFECT: n/a (non-default cell)` printed; the live off capture is the shipped arm. The weak-defect waiver did not fire here (shipped topPeakR ≥ 0.4 at all cells).

### Target B — bristle-solid + wc/default-wootha-050 (control: bristle-round + wc/default-wootha-050)

| Cell | shipped off: bands / duty / runs / top / bead | anchored on: bands / duty / runs / top / bead | ACROSS ratio |
|---|---|---|---|
| behavior | 1 / 92.95 / 46/46 / 48 px @ 0.7984 / 0.7984 | 1 / 86.13 / 503/503 / 3 px @ 0.4683 / 0.0327 | −7.3 % |
| s64 | 1 / 23.52 / 122/122 / 3 px @ 0.3912 / 0.0000 | 1 / 22.10 / 124/124 / 3 px @ 0.0863 / 0.0000 | −6.0 % |
| s256 | 1 / 97.79 / 256/256 / 93 px @ 0.2089 / 0.0000 | 1 / 79.49 / 256/256 / 93 px @ 0.2128 / 0.0000 | −18.7 % |
| s1024 | 1 / 215.79 / 80/943 / 3 px @ 0.1999 / 0.1476 | 1 / 172.62 / 80/833 / 3 px @ 0.1255 / 0.0415 | −20.0 % |

- BEAD-GONE: behavior passes on share + ceiling (anchored bead 0.0327 vs shipped 0.7984); the waiver printed at s64/s256/s1024 (shipped topPeakR 0.3912 / 0.2089 / 0.1999 < 0.4 — declared weak-defect rule, never fitted).
- CONTINUITY: behavior 503/503 ≥ 46/46, s64 124/124 ≥ 122/122, s256 256/256 ≥ 256/256 — pass. s1024 median 80 ≥ 80 passes; s1024 max 833 < 943 **fails**.
- Failing set: exactly {s1024 on-max continuity} — identical in solid and control (subset holds). No measured-gap STOP was warranted.
- Cross-check: the bundled on-textured digests (c2d7a147 / 4cc18c72 / e75bc2bf / dcbacba4) exactly match the Task 2 plumbing capture `q1-plumbing-check` (same cell, separate invocation).

### Determinism (per-stroke, byte-identical repeat renders)

| Compare | Exit | Reading |
|---|---|---|
| `compare.mjs q1-solid-tipab-on-textured --other q1-solid-tipab-on-repeat` | **0** | 12/12 fields equal |
| `compare.mjs q1-solid-bundled-on-textured --other q1-solid-bundled-on-repeat` | **0** | 12/12 fields equal |
| `compare.mjs tip-law-on-textured --other tip-law-on-repeat` | **0** | 12/12 fields equal |

### Measured find — the probe scene cannot distinguish the two acrylic rows

All 11 solid captures per target are digest-identical to their bristle-round control. The scene pins the tool bag through explicit params (`bristleLineParams` + `NEUTRAL_TOOL_OVERRIDES`), and both responses share `ACRYLIC_RESPONSE_PHYSICS` and the same procedural `bristleTip`; the row's differentiator is its landing bag, which the probe does not apply. The bag is pinned by the Task 1/2 tests (`brushes.test.ts`, `aquarelleBrushDefaults.test.ts`); its live look is the artist's Studio UAT row, below.

## Files Created/Modified

- `packages/efx-watercolor/src/playground/brushes.ts` — `bristle-solid` row + `BRISTLE_RESPONSE_IDS` membership
- `packages/efx-watercolor/src/playground/brushes.test.ts` — classification, ids (19), presets, 16-key bag, texture binding pins
- `packages/efx-watercolor/src/playground/dryMedia.test.ts` — SEVEN→EIGHT dry ids
- `packages/efx-watercolor/probe/medium-engine/tipLaw.mjs` — cell operands, collision guard, label-derived gates, textured-cell assertions, non-default shipped arm, waiver extension
- `packages/efx-watercolor/probe/medium-engine/run.mjs` — bundled `wc/` manifest resolution + base64 pageQuery plumbing
- `packages/efx-watercolor/probe/medium-engine/probe.ts` — `readBundledTipMask` / `registerBundledProbeTip` before the first stroke
- `packages/efx-watercolor/probe/medium-engine/harness.test.ts` — four stale pins corrected to shipped literals + new contract pins (224 tests green)
- `packages/efx-watercolor/probe/medium-engine/compare.mjs` — bundled `wc/` namespace in the bristle-tip invariant
- `app/src/components/physic-paint/view/aquarellePresetSelection.test.ts` — nineteen ids
- `app/src/components/physic-paint/view/PhysicsPaintBrushMenu.test.ts` — seven acrylic defaults
- `app/src/components/physic-paint/view/brushGroups.test.ts` — [11, 8]
- `app/src/components/physic-paint/view/aquarelleBrushDefaults.test.ts` — Solid Bristle landing bag + count renames
- `app/src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts` — eight medium rows

## Decisions Made

- Appended `bristle-solid` between `bristle-fiber-soft` and Pen; Pen last, `bristle-round` still the acrylic group's first preset (D-03).
- The landing bag is the spike-012 study panel mapped 1:1; no colour port, procedural `bristleTip`, no new pass or clump law (D-01).
- Probe defaults must stay byte-identical: fixed `tip-law-*` names on the default cell; label-derived names only for moved cells; every new print/assertion conditional on `nonDefaultCell` (or using effective operands whose default rendering is identical).
- `compare.mjs` requires `tipMix 1` for bundled `wc/` ids — the page registers those bytes, so a fallback there is a plumbing failure, not a valid outcome.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] compare.mjs rejected the legitimately registered bundled mask**
- **Found during:** Task 2 verify (`compare.mjs q1-plumbing-check --other q1-plumbing-repeat`)
- **Issue:** the bristle-tip scenario invariant hard-coded "only probe/tip-ab is registered — an unknown id must fall back", so a `wc/` capture with `tipMix 1` failed with "which this probe never registers". The invariant contradicted the new bundled-mask arm (and would also fail Task 3's bundled determinism compares).
- **Fix:** added `BUNDLED_TIP_PREFIX = 'wc/'`; the invariant now requires `tipMix 1` for bundled ids ("the bundled mask did not compose: ... the mask bytes never reached the page") and keeps the fallback law for every other unknown id. No bar weakened; a new failure mode was added.
- **Files modified:** `packages/efx-watercolor/probe/medium-engine/compare.mjs`, `harness.test.ts` (two new pins)
- **Verification:** `compare.mjs q1-plumbing-check --other q1-plumbing-repeat` PASS (12/12); harness suite 224/224; all later bundled compares pass.
- **Committed in:** `53bbddce0`

### Documented plan deviations

**2. Task 3 Step 3's "all 11 default compares exit 0" cannot hold for `tip-law-on-s1024` (pre-existing invariant, not a regression)**
- All 12 compared fields are equal for that gate (**0 differing fields**), and the identical `tipBands 0` reading exists in the pre-change artifact; the standalone compare trips only the pre-existing scenario invariant "tipBands 0 is not a positive band count" on the declared s1024 sparse-mask collapse (the sweep itself lists "s1024: tip-law-on-s1024 tipBands 0" and "tipAcrossDuty 0.00" among its declared failures). Per Task 3's "do not change any law, bar threshold or baseline", no fix was applied; byte identity is proven by the field-level result. The other 10 compares exit 0 with 12/12 fields equal.

Note: the prescribed control `--brush bristle-round --texture probe/tip-ab` equals the default cell, so its gates necessarily carry the fixed `tip-law-*` names; it re-rendered them byte-identically (its log shows the same digests).

**Total deviations:** 1 auto-fixed (Rule 1), 1 documented plan-verify over-strictness (no code change).
**Impact on plan:** The auto-fix was required for the plan's own Task 2/Task 3 compares; no frozen surface or bar was touched. No scope creep.

## Issues Encountered

None beyond the two deviations above.

## Threat Model Outcome

- T-261206-bz1-01 (tampering with bundled mask bytes): **mitigated** as designed — ids resolve only through the repo-local manifest under `app/src/assets/brush-tips/`; exactly 262144 bytes enforced in run.mjs and again in probe.ts; `tipMaskId` must equal the requested texture; registration through the shipped fail-closed `registerMask`.
- T-261206-bz1-02 (pageQuery size): **accepted** — local file:// page with `--allow-file-access-from-files`; measured working (all bundled sweeps).

## Frozen-Surface Statement

No edit to `shaders.ts`, `Engine.ts`, `brushBridge.ts` marker logic, `codec.ts`, or any AQTL/record surface; no new pass, render target, or reference tip asset; no dev server; no baseline refresh; no push. Existing brushes stayed byte-identical (neutral-identity + watercolor-50 + the default tip-law sweep prove it). `probe.bundle.js` is generated and gitignored — never committed or hand-edited.

## Studio UAT — APPROVED 2026-12-06

| # | Step | Expected | Verdict |
|---|---|---|---|
| U1 | Open Studio, pick **Solid Bristle** in the acrylic group (between Fiber soft and Pen 1B) | Row selectable; defaults land (size 120, load 43, dry 26, feather noise 86) | **PASS** — selectable between Fiber soft and Pen 1B; the bag lands (size 120, load 43, dry 26, feather noise 86, grain 35, emboss 2, procedural tip) |
| U2 | Paint a dry stroke with an artist pigment | Broken hair lanes and a dry edge consistent with the spike-012 study; no new clump law or pass | **PASS** — paints through the gather with the artist's pigment; broken hair lanes and a dry edge are present |

Artist verdict: **APPROVED 2026-12-06.** No dev server was run by the agent.

### Non-blocking observation — carried to Q4 landing defaults (no law change)

- The fiber reads **dense at the stroke edge** and **at the exit transition** with the Q1
  landing bag. Recorded for the Q4 landing-defaults pass; **no law, bar or baseline is
  changed for it** in Q1 (artist's ruling 2026-12-06).

## Task Commits

Each task was committed atomically (measured from the plan base `49b45b9ad`):

1. **Task 1 (RED): pin the Solid Bristle row and library placement** — `aedae1c24` (test)
2. **Task 1 (GREEN): land the Solid Bristle row and its landing bag** — `db3048b55` (feat)
3. **Task 2: extend the tip-law probe for cell operands and bundled masks** — `53bbddce0` (feat)

Task 3 is measurement/reporting; its artifact (this SUMMARY) and the STATE update are intentionally left uncommitted for the orchestrator (docs artifacts are not committed by the executor).

## Self-Check: PASSED

- `git merge-base --is-ancestor aedae1c24 HEAD` → FOUND
- `git merge-base --is-ancestor db3048b55 HEAD` → FOUND
- `git merge-base --is-ancestor 53bbddce0 HEAD` → FOUND
- SUMMARY file exists at the planned path; all 13 modified files exist at HEAD.

## Next Phase Readiness

- The Solid Bristle row is landed, pinned, paintable and **UAT APPROVED (2026-12-06)**; the tip-law probe can measure any brush/mask cell without touching committed baselines.
- The declared h8x sparse-mask state persists unchanged (10 failures) — no new law was added, per SPEC §Q1.
- Q2 (relief map adaptation) can build on the Q1 response row. Carry-over for Q4 landing defaults: the fiber reads dense at the stroke edge and at the exit transition (recorded, no law change).
