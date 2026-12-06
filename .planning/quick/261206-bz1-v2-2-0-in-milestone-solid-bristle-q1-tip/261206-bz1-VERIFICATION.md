---
phase: 261206-bz1
verified: 2026-12-06T08:45:13Z
status: passed
score: 6/6 must-haves verified
covered_files:
  - .planning/quick/261206-bz1-v2-2-0-in-milestone-solid-bristle-q1-tip/261206-bz1-PLAN.md
  - .planning/quick/261206-bz1-v2-2-0-in-milestone-solid-bristle-q1-tip/261206-bz1-SUMMARY.md
  - app/src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts
  - app/src/components/physic-paint/view/PhysicsPaintBrushMenu.test.ts
  - app/src/components/physic-paint/view/aquarelleBrushDefaults.test.ts
  - app/src/components/physic-paint/view/aquarellePresetSelection.test.ts
  - app/src/components/physic-paint/view/brushGroups.test.ts
  - packages/efx-watercolor/probe/medium-engine/compare.mjs
  - packages/efx-watercolor/probe/medium-engine/harness.test.ts
  - packages/efx-watercolor/probe/medium-engine/probe.ts
  - packages/efx-watercolor/probe/medium-engine/run.mjs
  - packages/efx-watercolor/probe/medium-engine/tipLaw.mjs
  - packages/efx-watercolor/src/playground/brushes.test.ts
  - packages/efx-watercolor/src/playground/brushes.ts
  - packages/efx-watercolor/src/playground/dryMedia.test.ts
covered_digest: "v4:sha256:bcb2eedf1a7881407e985bf1d7e5cf25fcac60a1e8bc8e7d7be24a70d230e5c7"
behavior_unverified: 0
overrides_applied: 0
human_verification:
  - test: "U1 — Open Studio, select the Brush tool, open the response dropdown/library and pick Solid Bristle (listed in the acrylic group between Fiber soft and Pen 1B)."
    expected: "The row is selectable; the landing bag lands (size 120, load 43, dry 26, feather noise 86, grain 35, emboss 2, procedural tip); Pigment/Granulation read the mapped values."
    why_human: "Selectability is covered by table-driven unit tests, but the live Studio click path and the landed slider values are a user-flow check; the agent does not run the dev server."
  - test: "U2 — Paint a dry stroke with an artist pigment using Solid Bristle."
    expected: "Broken hair lanes and a dry edge consistent with the spike-012 MAGENTA_BRISTLES study; no new clump law or pass; the stroke uses the artist's selected pigment (no ported colour)."
    why_human: "The painted look is a visual judgment. The probe scene pins the tool bag through explicit params, so the probe cannot distinguish the row's landing bag from bristle-round; the artist's live session is the authority."
---

# Quick 261206-bz1: v2.2.0 in-milestone — Solid Bristle Q1 (tip tracer) Verification Report

**Phase Goal:** Execute `SPECS/v2.2.0-medium-engine/GSD-QUICKS-SOLID-BRISTLE.md` §Q1: one selectable Solid Bristle response painting through the shipped per-bristle gather and the shipped 261203-h8x tip pipeline — tip law frozen (`tipStrokeAnchored` reused, never re-derived), existing brushes byte-identical, no reference tip asset, no new pass/target, no dev server, no push. Gates: identity digests, per-stroke determinism, BEAD-GONE / CONTINUITY / ACROSS non-collapse, Studio UAT.
**Verified:** 2026-12-06T08:45:13Z (HEAD `53bbddce0`, range `49b45b9ad..53bbddce0` + uncommitted PLAN patch / SUMMARY)
**Status:** passed (human UAT rows APPROVED 2026-12-06)
**Re-verification:** No — initial verification; UAT verdict recorded after the artist's live session

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | Solid Bristle is selectable in Studio and paints through the shipped BRISTLE_GATHER and tip pipeline with the artist's pigment: study-derived bag (size 120, load 43, dry 26, feather noise 86), procedural bristleTip, no new pass/target/clump law (D-01, D-03) | ✓ VERIFIED | Row at `packages/efx-watercolor/src/playground/brushes.ts:695-724` with the exact 16-key bag, `textureId: null`, `tip: bristleTip`, `...ACRYLIC_RESPONSE_PHYSICS` (roughness 0.4, pressureLink/speedLink 0); id in `BRISTLE_RESPONSE_IDS` (line 349); selection surfaces derive from `BRUSH_PRESETS` (`brushToolFamily.ts:43`, `AquarelleGlobalsPanel.tsx:275`, `brushMenuPresets.ts`); a fresh verifier-run probe render of `--brush bristle-solid` painted through the anchored textured path (tipMix 1, tipStrokeAnchored true, digest c2d7a147…). No `color`/`feather`/fluid keys (16-key pin, `brushes.test.ts:604-647`). Only `brushes.ts` changed among non-test `src/` files — no new pass/target |
| 2 | Row sits inside the acrylic group BETWEEN `bristle-fiber-soft` and Pen 1B; Pen last, bristle-round the group's first, no id renamed/reordered (D-03) | ✓ VERIFIED | Table order at HEAD: watercolor 11 → `bristle-round` (555) … `bristle-fiber-soft` → `bristle-solid` (703) → `pen` (732); `git diff` of `brushes.ts` adds only the row + id (no reorder/rename); app pins: `aquarellePresetSelection.test.ts` (19 ids), `brushGroups.test.ts` `[11, 8]`, `AquarelleGlobalsPanel.test.ts` 8-response list |
| 3 | With the new row unselected, every existing brush stays byte-identical: neutral-identity and watercolor-50 match committed baselines; the default tip-law sweep reproduces the pre-change captures and bar set digest-for-digest (frozen seam 2) | ✓ VERIFIED | `compare.mjs neutral-identity` PASS 12/12 (d2bd637a/291d4a11/6ba88334/13b8af1d); `compare.mjs watercolor-50` PASS 12/12 (2b4a86d7/7f56e401/bc74be59/432f3a3f); fresh verifier-rendered default cell (`bristle-round` + `probe/tip-ab`, shipped law) equals the committed `tip-law-off-textured` baseline 12/12; `q1-pre`/`q1-post` sweeps both exit 1 and their logs are byte-identical after the banner; 10/11 default captures compare 12/12 equal vs the copied pre-change captures, the 11th (`tip-law-on-s1024`) is 0 differing fields with the pre-existing `tipBands 0` invariant (identical reading in the pre-change artifact) |
| 4 | The tip-law probe can drive any brush/texture cell without colliding with committed `tip-law-*` / `neutral-identity` / `watercolor-50` names, and a bundled `wc/default-*` mask provably reaches the page (tipTextureId echo, tipMix 1, tipNote null) | ✓ VERIFIED | `tipLaw.mjs`: `readFlag('--brush'/'--texture', …)`, `nonDefaultCell`, the `tip-law` label guard (exit 2), label-derived `cellGate`/`ladderGate`; `run.mjs` manifest-resolved base64 `tipMaskId`/`tipMaskB64`; `probe.ts` `readBundledTipMask` + `registerBundledProbeTip` after `registerProbeTip` (pins at `harness.test.ts:1847-1906`). Fresh verifier-run capture: `brush='bristle-solid'`, `tipTextureId='wc/default-wootha-050'`, `tipMix=1`, `tipNote=null`, `tipStrokeAnchored=true` (manifest `wootha-050.mask`, 262144 B) |
| 5 | BEAD-GONE, CONTINUITY and ACROSS run on bristle-solid + probe/tip-ab and on bristle-solid + a bundled wc/default-* mask, each against a bristle-round control on the same texture; per-stroke determinism is byte-identical on repeat renders | ✓ VERIFIED | Captured sweeps present (`/tmp/medium-engine/q1-solid-tipab-*`, `q1-round-tipab-*`, `q1-solid-bundled-*`, `q1-round-bundled-*`); solid failing sets equal their controls (10/10 on tipab, 1/1 on bundled — subset holds); bundled behavior shows BEAD-GONE/CONTINUITY evidence (anchored bead 0.0327 vs shipped 0.7984; runs 503/503 vs 46/46); two fresh verifier renders of the anchored bundled cell compare 12/12 equal; all three recorded determinism compares re-run PASS |
| 6 | The artist opens Studio, picks Solid Bristle and paints a stroke | ✓ VERIFIED — UAT APPROVED 2026-12-06 | Artist's live verdict: U1 PASS — selectable between Fiber soft and Pen 1B, the bag lands (size 120, load 43, dry 26, feather noise 86, grain 35, emboss 2, procedural tip); U2 PASS — a dry stroke paints through the gather with the artist's pigment, broken hair lanes and a dry edge present. Non-blocking Q4 observation recorded (fiber dense at the stroke edge and the exit transition; no law change) |

**Score:** 6/6 truths verified (the human UAT truth was approved 2026-12-06).

### Required Artifacts

| Artifact | Expected | Status | Details |
| -------- | -------- | ------ | ------- |
| `packages/efx-watercolor/src/playground/brushes.ts` | Row + id | ✓ VERIFIED | Exists, substantive, wired through `isBristleResponse` (Engine.ts:1144/3292/3349/3496; brushBridge.ts:141) and `BRUSH_PRESETS` consumers |
| `packages/efx-watercolor/src/playground/brushes.test.ts` | Pins-first coverage | ✓ VERIFIED | Exists; 28 tests pass (classification, ids 19, bags, 16-key pin, procedural tip) |
| `packages/efx-watercolor/src/playground/dryMedia.test.ts` | Eight dry ids | ✓ VERIFIED | `DRY_IDS` lists `bristle-solid` between fiber-soft and pen; 3 tests pass |
| `app/src/components/physic-paint/view/aquarellePresetSelection.test.ts` | 19 ids | ✓ VERIFIED | Pin updated; file passes |
| `app/src/components/physic-paint/view/PhysicsPaintBrushMenu.test.ts` | 7 acrylic defaults | ✓ VERIFIED | Pin updated; file passes |
| `app/src/components/physic-paint/view/brushGroups.test.ts` | `[11, 8]` | ✓ VERIFIED | Pin updated; file passes |
| `app/src/components/physic-paint/view/aquarelleBrushDefaults.test.ts` | Landing-bag translate | ✓ VERIFIED | `bristle-solid` bag pinned (pigment=load 43); `-t "bristle-solid"` passes; the file's separate Pen-bag describe is the declared pre-existing red (see Anti-Patterns) |
| `app/src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts` | 8 medium rows | ✓ VERIFIED | `MEDIUM_RESPONSE_NAMES` includes Solid Bristle before Pen 1B; file passes |
| `packages/efx-watercolor/probe/medium-engine/tipLaw.mjs` | Cell operands + gates | ✓ VERIFIED | Substantive; defaults keep fixed gate names; label-derived names only when moved |
| `packages/efx-watercolor/probe/medium-engine/run.mjs` | Bundled-mask plumbing | ✓ VERIFIED | Manifest → 262144-byte check → base64 pageQuery; exercised by fresh verifier probe |
| `packages/efx-watercolor/probe/medium-engine/probe.ts` | Decode + register | ✓ VERIFIED | Exact-length decode + fail-closed `registerMask`; fresh verifier probe proved tipMix 1 |
| `packages/efx-watercolor/probe/medium-engine/harness.test.ts` | Pins corrected + new contract pins | ✓ VERIFIED | 224 tests pass; stale pins were corrected to literals that already existed at the plan base (verified via `git show 49b45b9ad:…` — `? 'chalk'`, `TIP_PROBE_DOTS = 450`, `1..2048`) |
| `.planning/quick/…/261206-bz1-SUMMARY.md` | Measured gate report | ✓ VERIFIED (uncommitted) | Claims independently re-derived below; matches the artifacts |

### Key Link Verification

| From | To | Via | Status | Details |
| ---- | -- | --- | ------ | ------- |
| `brushes.ts` row/id | `brushes.ts` `isBristleResponse` consumers | Row + `BRISTLE_RESPONSE_IDS` | WIRED | `isBristleResponse` used by Engine (4 sites) and brushBridge; `tipStrokeAnchored` honored in `resolveStrokeBrush` (brushBridge.ts:124) and uploaded at Engine.ts:4429. (The generic `verify.key-links` helper returned false "Target not referenced in source" — false negative for a self-reference/package import; manual trace confirms wiring) |
| `aquarellePaintControls.ts` | `brushes.ts` | `pickAquarelleBrush` → `applyAquarelleBrushDefaults` | WIRED | `pickAquarelleBrush` (aquarellePaintControls.ts:88) calls `applyAquarelleBrushDefaults`; `aquarelleRecordState.ts:346` reads `BRUSH_PRESETS.find(...).defaults` and maps named keys (load→Pigment/load, grain→granulation, sizePx→canonical px); response lists derive from `brushPresetsForTool` |
| `run.mjs` | `probe.ts` | `tipMaskId` + `tipMaskB64` pageQuery → `registerBundledProbeTip` → `registerMask` | WIRED | Source trace matches; fresh capture resolves (tipMix 1), proving the bytes traversed the page query and registry |
| `tipLaw.mjs` | `run.mjs` | `--brush`/`--texture` → spawn argv; label-derived names on moved cells | WIRED | `renderCell` spawns with the effective brush/texture; `q1-solid-*` captures exist under derived names; fresh verifier run used the same operands |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| -------- | ------------- | ------ | ------------------ | ------ |
| Response menu / dropdown | preset rows | `BRUSH_PRESETS` via `brushPresetsForTool` | Yes — table read, not a hardcoded list | ✓ FLOWING |
| Landing bag | `aquarelleParams` signal | `BRUSH_PRESETS[id].defaults` in `applyAquarelleBrushDefaults` | Yes — 16 named keys mapped | ✓ FLOWING |
| Bundled probe mask | mask bytes | `app/src/assets/brush-tips/manifest.json` → `.mask` file (262144 B) → base64 → `registerMask` | Yes — fresh capture tipMix 1, tipNote null | ✓ FLOWING |

No hollow props or static fallbacks found on these paths.

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| Engine brush pins | `pnpm --filter @efxlab/efx-watercolor exec vitest run src/playground/brushes.test.ts src/playground/dryMedia.test.ts` | 2 files / 31 tests pass | ✓ PASS |
| Probe harness pins | `… vitest run probe/medium-engine/harness.test.ts` | 224 tests pass | ✓ PASS |
| App catalog pins | `pnpm --filter efx-motion-editor exec vitest run` (4 catalog files) | 4 files / 81 tests pass | ✓ PASS |
| Landing-bag translate | `… vitest run aquarelleBrushDefaults.test.ts -t "bristle-solid"` | 1 passed / 19 skipped | ✓ PASS |
| Engine full suite | `pnpm --filter @efxlab/efx-watercolor exec vitest run` | 47 files, 1251 passed, 8 skipped; exit 0 | ✓ PASS |
| Engine typecheck | `pnpm --filter @efxlab/efx-watercolor exec tsc --noEmit` | exit 0 | ✓ PASS |
| App typecheck | `pnpm --filter efx-motion-editor exec tsc --noEmit` | exit 0 | ✓ PASS |
| Bundled mask reaches page (verifier process) | `run.mjs --gate q1-verify-plumbing --scenario bristle-tip --brush bristle-solid --stroke-size 80 --size 1024 --texture wc/default-wootha-050 --tip-mult 0.15 --tip-law anchored` | exit 0; tipTextureId `wc/default-wootha-050`, tipMix 1, tipNote null, tipStrokeAnchored true, digest c2d7a147… (matches the executor's capture) | ✓ PASS |
| Per-stroke determinism (verifier process) | same run as `q1-verify-plumbing-repeat` + `compare.mjs q1-verify-plumbing --other q1-verify-plumbing-repeat` | 12/12 fields equal | ✓ PASS |
| Default-cell identity (verifier process) | `run.mjs --gate verif-default-off-textured … --tip-law shipped` + compare vs committed `tip-law-off-textured` baseline | 12/12 fields equal | ✓ PASS |
| Identity gates | `compare.mjs neutral-identity`; `compare.mjs watercolor-50` | both PASS 12/12 vs committed baselines | ✓ PASS |
| Recorded determinism compares | `compare.mjs q1-solid-tipab-on-textured --other …on-repeat`; `q1-solid-bundled-on-textured --other …on-repeat`; `tip-law-on-textured --other tip-law-on-repeat` | all PASS 12/12 | ✓ PASS |
| Pre-change default captures | 11× `compare.mjs tip-law-<gate> --other q1pre-tip-law-<gate>` | 10 PASS 12/12; `on-s1024` exit 1 with 0 differing fields (pre-existing tipBands-0 invariant; same reading pre-change) | ✓ PASS (documented deviation) |

### Probe Execution

| Probe | Command | Result | Status |
| ----- | ------- | ------ | ------ |
| Bundled-plumbing probe (verifier) | `node …/run.mjs --gate q1-verify-plumbing … --brush bristle-solid --texture wc/default-wootha-050 --tip-law anchored` | exit 0, 5367 ms, captions echoed | PASS |
| Bundled-plumbing repeat (verifier) | `node …/run.mjs --gate q1-verify-plumbing-repeat …` + compare | exit 0, 12/12 equal | PASS |
| Default-cell identity probe (verifier) | `node …/run.mjs --gate verif-default-off-textured … --brush bristle-round --texture probe/tip-ab --tip-law shipped` + compare vs committed baseline | exit 0, 12/12 equal | PASS |
| Default sweep (executor capture) | `tipLaw.mjs --sweep q1-post` | exit 1 = reference `/tmp/q1-pre-default.exit` (1); log identical after banner; 11 captures captured | PASS (declared h8x state) |
| New-brush sweeps (executor captures) | `tipLaw.mjs --sweep q1-solid-tipab/--brush bristle-solid --texture probe/tip-ab`; `q1-round-tipab`; `q1-solid-bundled`; `q1-round-bundled` | Logs present (`/tmp/q1-{solid,round}-{tipab,bundled}.log`); solid failing sets equal their controls (10/10 and 1/1); captured digests re-compared above | PASS |

Note: the executor-produced sweep logs and captures were inspected rather than re-running the multi-minute headless sweeps; the verifier re-ran the single-cell probes, the determinism pair, and all compare instruments against the existing artifacts.

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ----------- | ----------- | ------ | -------- |
| 261206-bz1 | `261206-bz1-PLAN.md` | SPEC §Q1 gates: identity digests, per-stroke determinism, BEAD-GONE/CONTINUITY/ACROSS non-collapse, Studio UAT | ✓ SATISFIED (automated) — Studio UAT pending | Identity gates + default sweep + determinism + both new-brush targets measured; UAT rows pending. (Quick-scoped id — no `REQUIREMENTS.md` row maps this id) |

### Decision Coverage

`gsd_run query check.decision-coverage-verify` → skipped, reason "no trackable decisions", message "No trackable decisions in CONTEXT.md." (0/0 honored). D-01/D-02/D-03 were instead traced in the Observable Truths table.

### Test Quality Audit

| Test File | Linked Req | Active | Skipped | Circular | Assertion Level | Verdict |
|-----------|-----------|--------|---------|----------|-----------------|---------|
| brushes.test.ts / dryMedia.test.ts / app catalog files / harness.test.ts | 261206-bz1 | All active (0 disabled) | 0 | None — identity baselines are committed pre-change artifacts; harness pins are literal source assertions | Value (exact bags/ids/digests) + Behavioral (probe renders) | Adequate |

**Disabled tests on requirements:** 0. **Circular patterns detected:** 0. **Insufficient assertions:** 0.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| `app/src/components/physic-paint/view/aquarelleBrushDefaults.test.ts`; `brushGroupMedium.test.ts` | 402; 454 | Stale Pen size pin (expects 10 px, shipped bag is 12 px) — declared pre-existing, predates the quick (commit `b528e6f5d`, ancestor of `49b45b9ad`) | ⚠️ WARNING (declared) | The app suite's 4-file/5-test failure set is exactly the declared baseline (verified from `/tmp/q1-app-suite.json`: 1+2+1+1 failures). Not a must-have for this quick; left untouched per plan |
| `packages/efx-watercolor/probe/medium-engine/tipLaw.mjs` | ~486 | Moved-cell diagnostics still label the live shipped arm "committed pre-change baseline" (code-review WR-02) | ℹ️ INFO | Display-only; comparisons are correct. Reviewer already flagged it |
| Probe scene vs row bag | — | `bristle-solid` and `bristle-round` captures are digest-identical on both targets because the probe pins the tool bag via explicit params (SUMMARY "measured find") | ℹ️ INFO | The row's differentiator is pinned by unit tests and judged in Studio UAT; honestly documented, not a gate failure |
| `app/src/components/physic-paint/view/brushResponseThumbAssets.ts` | 22-30 | No painted swatch for `bristle-solid`; canvas fallback | ℹ️ INFO | Deliberate per plan (do not edit this file); code-review IN-04 |

No `TBD`/`FIXME`/`XXX` debt markers, no `TODO`/`HACK`/`PLACEHOLDER`, no disabled tests, no stubs in the changed files.

### Human Verification Required

#### 1. U1 — Select Solid Bristle in Studio — **PASS (2026-12-06)**

**Test:** Open Studio, select the Brush tool, open the response dropdown/library, and pick **Solid Bristle** (acrylic group, between Fiber soft and Pen 1B).
**Expected:** The row is selectable; the landing bag lands (size 120, load 43, dry 26, feather noise 86, grain 35, emboss 2, procedural tip); Pigment/Granulation show the mapped values.
**Why human:** The live Studio pick path and landed control values are a user-flow check; the agent does not run the dev server.
**Outcome:** Artist verdict PASS — selectable between Fiber soft and Pen 1B; the bag lands (size 120, load 43, dry 26, feather noise 86, grain 35, emboss 2, procedural tip).

#### 2. U2 — Paint a dry stroke and judge the look — **PASS (2026-12-06)**

**Test:** Paint a dry stroke with an artist pigment using Solid Bristle.
**Expected:** Broken hair lanes and a dry edge consistent with the spike-012 MAGENTA_BRISTLES study; the artist's selected pigment is used (no ported colour); no new clump law or pass.
**Why human:** Visual judgment. The probe scene pins the tool bag, so the probe cannot distinguish the row's landing bag from its siblings — the artist's live session is the authority (per the SUMMARY and the project's no-done-before-UAT rule).
**Outcome:** Artist verdict PASS — paints through the gather with the artist's pigment; broken hair lanes and a dry edge are present.

### Non-blocking observation (recorded for Q4, no law change)

- The fiber reads **dense at the stroke edge** and **at the exit transition** with the Q1
  landing bag. Carried to the Q4 landing-defaults pass; no law, bar or baseline is changed
  for it in Q1 (artist's ruling 2026-12-06).

### Gaps Summary

None found. The Solid Bristle row and id are landed exactly as specified (study-derived 16-key bag, procedural tip, placed between Fiber soft and Pen 1B), the frozen 261203-h8x tip law and all frozen surfaces are untouched (only `brushes.ts` changed among non-test `src/` files), existing brushes are proven byte-identical (committed identity baselines, a fresh verifier default-cell render, and the digest-for-digest default sweep), the probe drives the new brush and the bundled `wc/default-wootha-050` mask with collision-safe names and proof the bytes reach the page, and the BEAD-GONE/CONTINUITY/ACROSS/determinism gates were measured on both targets against bristle-round controls. The artist's Studio UAT (U1/U2) **PASSED 2026-12-06**; the Q4 observation (fiber dense at the stroke edge and exit transition) is recorded with no law change.

---

_Verified: 2026-12-06T08:45:13Z_
_Verifier: Claude (gsd-verifier)_
