---
phase: 261128-r9p
verified: 2026-11-28T21:21:10Z
status: human_needed
score: 4/5 must-haves verified
covered_files:
  - .planning/quick/261128-r9p-ajouter-un-floutage-des-bords-based-on-b/261128-r9p-PLAN.md
  - .planning/quick/261128-r9p-ajouter-un-floutage-des-bords-based-on-b/261128-r9p-SUMMARY.md
  - app/src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts
  - app/src/components/physic-paint/view/aquarelleParamVisibility.test.ts
  - app/src/components/physic-paint/view/aquarelleParamVisibility.ts
  - app/src/components/physic-paint/view/aquarelleRecordState.ts
  - app/src/components/physic-paint/view/brushGroupMedium.test.ts
  - app/src/components/physic-paint/view/mediumSelection.test.ts
  - packages/efx-watercolor/probe/medium-engine/compare.mjs
  - packages/efx-watercolor/probe/medium-engine/edgeBlur.mjs
  - packages/efx-watercolor/probe/medium-engine/harness.test.ts
  - packages/efx-watercolor/probe/medium-engine/probe.ts
  - packages/efx-watercolor/probe/medium-engine/run.mjs
  - packages/efx-watercolor/src/playground/Engine.ts
  - packages/efx-watercolor/src/playground/coverageLifecycle.test.ts
  - packages/efx-watercolor/src/playground/edgeBlur.test.ts
  - packages/efx-watercolor/src/playground/mediums.test.ts
  - packages/efx-watercolor/src/playground/mediums.ts
  - packages/efx-watercolor/src/playground/params.test.ts
  - packages/efx-watercolor/src/playground/params.ts
  - packages/efx-watercolor/src/playground/relief.test.ts
  - packages/efx-watercolor/src/playground/shaders.test.ts
  - packages/efx-watercolor/src/playground/shaders.ts
covered_digest: "v4:sha256:095f556e5a0fc8488b6f8941d675a3bfc887f20f2b8a81e251509c085ef4994e"
behavior_unverified: 1
overrides_applied: 0
behavior_unverified_items:
  - truth: "One undo reverses a blurred stroke including its spill, with the fluid sim asleep; Redo re-applies it."
    test: "Paint an acrylic band at Edge blur 60 / falloff 50 in Studio, let the stroke commit and the sheet settle, press one undo, then redo."
    expected: "The single undo restores the sheet including the spill ring (no residual blurred band), the wash/fluid sim never wakes (no reflow anywhere), and redo re-applies the same edge."
    why_human: "The source pins prove only the ordering (commitLayer grows the rect by ceil(radius)+1, clamps to the sheet, calls touch(expanded, false) BEFORE mergeStrokeLayer(expanded)); no automated test exercises the undo snapshot and redo re-application of the expanded rect at runtime — presence checks cannot observe the undo state or sim sleep."
human_verification:
  - test: "Row 1 — Inert default. With Edge blur 0, paint acrylic strokes on a fresh canvas."
    expected: "The canvas and every existing acrylic stroke look exactly as before; no edge change anywhere."
    why_human: "Byte identity is proven on the probe scene (neutral pair, bar a), but the shipped app surface (panels, presets, reopen) needs the artist's eye."
  - test: "Row 2 — Amount. Set Edge blur 40 and paint a band."
    expected: "Only the silhouette softens; interior coverage and colour are untouched; the edge reads as a gentle falloff, not a halo."
    why_human: "Visual judgement of 'gentle falloff, not a halo' cannot be asserted programmatically."
  - test: "Row 3 — Falloff as reach. At Edge blur 60, sweep Edge blur falloff from 0 to 100."
    expected: "The blur goes from rim-only to a band reaching visibly deeper into the mark, monotonically, with no hard band edge."
    why_human: "The probe's deep-tail bar proves monotonicity on a synthetic band; the live panel sweep and the absence of a hard band edge are visual."
  - test: "Row 4 — Live = committed. Stroke at Edge blur 60, then end the stroke, settle, leave the frame, reopen the key (forced re-render)."
    expected: "The edge seen during the gesture equals the edge after stroke end, after settle, and after reopen: no pop."
    why_human: "One-snippet/four-consumer wiring is pinned in source, but the live-vs-committed pixel parity across cache, reopen and re-render is a runtime visual check."
  - test: "Row 5 — Over a committed base. Lay a blurred stroke over existing paint."
    expected: "No pale halo, white fringe, zebra banding or dark rim; the spill is a slight symmetric bleed of a few pixels."
    why_human: "Defect classes (halo, fringe, banding) are only observable in the real compositing context."
  - test: "Row 6 — Undo / Redo. One undo of a blurred stroke, then redo (sim asleep)."
    expected: "One undo restores the base exactly including the spill with the wash asleep; redo re-applies it."
    why_human: "See behavior_unverified_items — no automated runtime test covers undo/redo of the expanded commit rect."
  - test: "Row 7 — No stall. Paint a long stroke at Edge blur 100."
    expected: "The canvas does not stall."
    why_human: "Performance feel under the live tap count is a runtime observation."
  - test: "Row 8 — Composition. Opacity 50 with Edge blur 40."
    expected: "A uniform glaze with a softened edge, matching the committed result after settle."
    why_human: "Combined-knob visual parity (live vs settled) needs the live canvas."
---

# Phase 261128-r9p: Edge blur + Edge blur falloff (acrylic Medium parameter) Verification Report

**Phase Goal:** Add edge blurring based on blur with a falloff control, as new Medium parameters surfaced in the UI (`Edge blur` + `Edge blur falloff`, acrylic only).
**Verified:** 2026-11-28T21:21:10Z
**Status:** human_needed
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | Acrylic Edge blur 0 is inert: the layer gate is `edgeFade > 0 \|\| edgeBlur > 0`, so blur 0 with Opacity 100 opens no layer and draws no merge (`edge-layer --edge 0` stays `--edge-structural` green), no extra pass runs, and a post-change `edge-layer --edge 60` capture matches its pre-change capture field for field. | ✓ VERIFIED | `Engine.ts:1117` ships the OR gate (with the smoothRelief/brush/bristle guards intact); `edgeBlurUniforms` binds `uBlurOn = edgeBlur > 0 ? 1 : 0` (Engine.ts:1247-1253). My structural run: "RESULT: PASS — the structural relation holds" (no layer allocated at `--edge 0`, 0 merges). My neutral pair: `compare.mjs 261128-r9p-post --other 261128-r9p-pre` → "0 differing field(s), 0 missing field(s)". Provenance: `261128-r9p-pre.json` mtime 20:43 predates the first r9p commit (20:47:57) and the law commit d018ea73a (20:56:08), so the baseline is genuinely pre-change (not vacuous); sweep bar (a) also reports "0 differing, 0 missing vs /tmp/medium-engine/261128-r9p-pre.json" plus the structural pass. |
| 2 | Edge blur > 0 softens only the silhouette: the rim's foot widens with amount, the deep tail grows with falloff, the deep core's committed FILM is byte-identical to the SAME scene's Edge-blur-0 commit over the exact-zero-mask region (display ≤ 1 LSB), and total absorbance stays within 5 % (redistribution, never erosion). | ✓ VERIFIED | My seven-bar sweep: bar (c) foot widening + `spillBeyondRaw` strictly positive at every blur > 0 and non-decreasing; bar (d) blur-40 deep tail f0 50.96 < f25 78.14 < f50 86.09 < f75 92.75 < f100 92.82; bar (e) worst \|delta mass\| 0.96 % across 35 combinations (tolerance 5 %); bar (f) footprint non-decreasing, outward profile zero past radius + 2; bar (g) 32 non-empty R combinations film byte-identical, display max 1 LSB, 3 recorded n/a (empty R), reference combination 100/50 non-empty (5 texels, film @ 4271fac6). Zero-mask region (exact-zero rim mask at the centre and all 16 ring taps) is computed once per combination from that combination's own radius/reach and sampled on BOTH captures. |
| 3 | The live stroke, the stroke-end commit, the settled sheet, the sheet cache, the export and a reopen/re-render all show the same edge — one STROKE_LAYER_BLUR snippet instantiated per consumer, consumed by displaySource(true) and the three merge passes with the same uniforms. | ✓ VERIFIED | `STROKE_LAYER_BLUR` defined exactly once (shaders.ts:2078) and emitted at exactly the four consumer sites: strokeLayerMergeFS (2258), strokeLayerCoverFS (2317), strokeLayerReliefFS (2334), displaySource(true) (2811); `displaySource(false)` — the export/bake path (`displayFS = displaySource(false)`, 3079) — contains no reference. `edgeBlurUniforms` defined once (1247) and called at 1321/1331/1342 (three merge programs) and 5143 (drawDisplay layerLive). Helpers `slbMask`/`slbPair`/`slbCover`/`slbProduct` exist once each with sampler parameters; the committed contribution is the D-05 product form `blur(a0·channel0)`. Source pins in edgeBlur.test.ts (package suite green, 1218 passed) lock all of the above. Live visual parity itself is UAT row 4. |
| 4 | One undo reverses a blurred stroke including its spill, with the fluid sim asleep; Redo re-applies it. | ⚠️ PRESENT_BEHAVIOR_UNVERIFIED | `commitLayer` (Engine.ts:1201-1222) ships `grow = Math.ceil(this.layerBlurRadius()) + 1`, the clamped expanded rect, `this.touch(expanded, false)` before `this.mergeStrokeLayer(expanded)` — ordering and coverage are pinned in source (edgeBlur.test.ts, coverageLifecycle.test.ts). But no automated runtime test exercises undo/redo of the spill with the sim asleep; the invariant is a state transition (snapshot/restore ordering) that presence checks cannot observe. Routed to human verification (UAT row 6), excluded from score. |
| 5 | Watercolor is untouched: the watercolor-50 probe baseline reproduces byte for byte and no blur row appears in the watercolor context. | ✓ VERIFIED | My `watercolor-50` reproduction: "0 differing field(s)" on all four digests, byteLength and dimensions; the 5 missing fields are the documented pre-existing census-schema staleness (baseline captured at da6ddeae/64-17, fields added by 64-31) — out of scope, no baseline edited. Visibility: both rows carry `paint: BRISTLE_MEDIA` with `BRISTLE_MEDIA = ['acrylic']` (aquarelleParamVisibility.ts:142, 201-207); the watercolor `Edges` row is WATERCOLOR_ONLY so the two never co-render; visibility/panel/medium tests all green. |

**Score:** 4/5 truths verified (1 present, behavior-unverified)

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `packages/efx-watercolor/src/playground/shaders.ts` | STROKE_LAYER_BLUR snippet (slbMask, slbPair, slbCover, slbProduct) consumed by 3 merge shaders + displaySource(true) only | ✓ VERIFIED | Snippet at 2078; four consumers at 2258/2317/2334/2811; displaySource(false) clean; `slbProduct` multiplies RAW cover × RAW channel before the pair weight (`texture(coverTex,tap).x * texture(channelTex,tap).x` inside the gather); uBlurOn early returns present. |
| `packages/efx-watercolor/src/playground/Engine.ts` | edgeBlur/edgeBlurFalloff uniforms, calibration constants, layerStrokeActive branch, expanded commit rect + undo protection | ✓ VERIFIED | `EDGE_BLUR_RADIUS_MAX = 24` / `EDGE_BLUR_REACH_MAX = 40` with declared bands (528-529); `layerStrokeActive` OR gate (1117); `edgeBlurUniforms` (1247-1253) called at 1321/1331/1342/5143; `commitLayer` grows/clamps/touches-before-merge (1201-1222); `layerBlurRadius()` (1237-1239). |
| `packages/efx-watercolor/src/playground/params.ts` | canonical edgeBlur/edgeBlurFalloff with /100 mapping | ✓ VERIFIED | Fields (113, 118); defaults 0 / 50 (174-175); `clamp01(num(p.edgeBlur, d.edgeBlur) / 100)` and falloff (295-296); params.test.ts pins green. |
| `packages/efx-watercolor/src/playground/mediums.ts` | twenty medium keys including edgeBlur 0 / edgeBlurFalloff 50 | ✓ VERIFIED | `MediumParamKey` includes both (67-68); watercolor derives from the canonical bag (110-111); acrylic literal 0 / 50 (182-183); mediums.test.ts MEDIUM_KEYS 20 pins green. |
| `app/src/components/physic-paint/view/aquarelleParamVisibility.ts` | the two acrylic-only paint-group rows | ✓ VERIFIED | `Edge blur` (201) and `Edge blur falloff` (203-207), group `paint`, `paint: BRISTLE_MEDIA` (= ['acrylic']); wired into AquarelleGlobalsPanel.tsx via `visibleAquarelleParamGroups` and PhysicsPaintTopBar.tsx via `isAquarelleParamRowVisible`; 22-row table pin green. |
| `packages/efx-watercolor/probe/medium-engine/edgeBlur.mjs` | the sweep driver carrying the seven bars | ✓ VERIFIED | Ran it myself: 35 combinations rendered, seven bars PASS; per-combination region-only pairing (`--core-radius/--core-reach`) on both captures; empty R recorded n/a; reference 100/50 non-empty. |
| `packages/efx-watercolor/src/playground/edgeBlur.test.ts` | source pins for the law, the gate, the expanded rect and the display gating | ✓ VERIFIED | 15 source-scan pins (snippet once/4 consumers, displayFS blur-free, helper signatures once each, pair form, product form, uBlurOn early returns, OR gate, 4 uniform call sites, calibration bands, expanded-rect ordering); package suite green. |

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `Engine.ts` | `shaders.ts` | `edgeBlurUniforms()` binds uBlurOn/uBlurRadius/uBlurReach/uBlurSheet to displayLayerFS and the three merge programs | WIRED | One binder (1247), four call sites (1321/1331/1342 + 5143); pinned by edgeBlur.test.ts ("4 edgeBlurUniforms calls"). |
| `params.ts` | `Engine.ts` | `toEngineParams` maps the canonical 0..100 globals onto the 0..1 Params bag | WIRED | `/100` + clamp01 at params.ts:295-296; `DEFAULT_PARAMS.edgeBlur 0 / edgeBlurFalloff 0.5` (181-182); params.test.ts /100 and fallback pins green. |
| `Engine.ts` | `Engine.ts` | `commitLayer` grows layerRect by ceil(radius)+1, clamps to the sheet, calls `touch(expanded, false)` before `mergeStrokeLayer(expanded)` | WIRED | Confirmed in source (1201-1222: `const grow = Math.ceil(this.layerBlurRadius()) + 1;` … `this.touch(expanded, false); this.mergeStrokeLayer(expanded);`); pins updated deliberately; the zero `mergeStrokeLayer(rect)` call is pinned. Runtime undo/redo behavior is truth 4 — behavior-unverified. |
| `app/src/components/physic-paint/view/aquarelleParamVisibility.ts` | `app/src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts` | `visibleAquarelleParamRows` drives the panel rows; the Reset literals pin the record key order | WIRED | Panel consumes `visibleAquarelleParamGroups`; the two rows appear in the acrylic paint list (11 → 13); RESET_EXPECTED / ACRYLIC_RESET_EXPECTED carry edgeBlur 0 / edgeBlurFalloff 50 and the round-trip 55/5 → 0/50 pin is green. |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
|----------|---------------|--------|--------------------|--------|
| AquarelleGlobalsPanel rows (`Edge blur`, `Edge blur falloff`) | persisted record → `aquarelleParams` | `AQUARELLE_GLOBAL_KEYS` includes both keys (aquarelleRecordState.ts:185-186; defaults 0/50 at 216-217; patch validator accepts them at 1522) → `toEngineParams` /100 (params.ts:295-296) → `Params.edgeBlur/edgeBlurFalloff` → `edgeBlurUniforms` (Engine.ts:1247) → GLSL uBlurOn/uBlurRadius/uBlurReach → STROKE_LAYER_BLUR helpers → committed pixels | Yes | ✓ FLOWING — proven behaviorally, not just by grep: varying the operand changes the committed profile monotonically (ramp foot bar c), varying falloff grows the deep tail (bar d), and the mass delta stays ≤ 0.96 % (bar e). The knobs demonstrably reach the raster. |
| Sweep readings (`edgeBlur.mjs`) | probe capture JSON | `run.mjs` per-gate captures to `/tmp/medium-engine/<gate>.json`; the driver renders real combinations and digests real committed film/display bytes (FNV-1a over the region) | Yes | ✓ FLOWING — 35 real captures; bar (g) digests differ per combination and match the blur-0 comparison byte-for-byte over R. |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Seven-bar sweep on the final tree | `node packages/efx-watercolor/probe/medium-engine/edgeBlur.mjs --sweep 261128-r9p` | `bars: (a) PASS \| (b) PASS \| (c) PASS \| (d) PASS \| (e) PASS \| (f) PASS \| (g) PASS` — "PASS: 35 combinations rendered, seven bars hold" | ✓ PASS |
| Neutral byte identity (blur 0) | `run.mjs --gate 261128-r9p-post --scenario edge-layer --edge 60` then `compare.mjs 261128-r9p-post --other 261128-r9p-pre` | 0 differing, 0 missing (1 scenario invariant failed — pre-existing be7f56bbb, carried identically on both sides) | ✓ PASS |
| Structural gate (`--edge 0`) | `run.mjs --gate 261128-r9p-structural --scenario edge-layer --edge 0` + `compare.mjs 261128-r9p-structural --edge-structural` | "RESULT: PASS — the structural relation holds" (no layer allocated, 0 merges) | ✓ PASS |
| Watercolor baseline reproduction (D-01) | `run.mjs --gate watercolor-50 --scenario watercolor-50 --size 1080` + `compare.mjs watercolor-50` | 0 differing; 5 missing = the documented pre-existing census fields (`opaqueExportMinAlpha`, `opaqueExportMinAlphaSurface`, `visibleAlphaMaxDelta`, `visibleAlphaSamples`, `visibleAlphaWorstAt`) | ✓ PASS (digest surface) |
| Package suite | `pnpm --dir packages/efx-watercolor exec vitest run` | 45 files, 1218 passed, 8 skipped | ✓ PASS |
| Package typecheck | `pnpm --dir packages/efx-watercolor run check` | exit 0 | ✓ PASS |
| App typecheck | `pnpm --dir app exec tsc --noEmit` | exit 0 | ✓ PASS |
| App suite | `pnpm --dir app exec vitest run` | 9918 passed, 1 failed, 1 skipped, 96 todo — the single failure is the documented pre-existing stale `onStrokeEnd(tool)` pin in an untouched file (see Known Out-of-Scope Items) | ✓ PASS modulo pre-existing out-of-scope failure |

### Probe Execution

| Probe | Command | Result | Status |
|-------|---------|--------|--------|
| Edge-blur sweep driver | `node packages/efx-watercolor/probe/medium-engine/edgeBlur.mjs --sweep 261128-r9p` | exit 0; 35 combinations; seven bars PASS; reference 100/50: R 5 texels, film `4271fac6`, display max 0 LSB | PASS |
| Edge-blur scene registration | `harness.test.ts` (via package suite) | edge-blur appended LAST in the closed chain and message; tail anchors intact; `--blur`/`--blur-falloff` refusals and region-only operand refusals pinned | PASS |

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|-------------|-------------|--------|----------|
| 261128-r9p | 261128-r9p-PLAN.md (`requirements: [261128-r9p]`) | Edge blur + falloff as new Medium parameters in the UI | ✓ SATISFIED (automated surface) | 5 truths (4 verified, 1 behavior-unverified routed to human), 7 artifacts, 4 key links wired; sweep 7/7 PASS; package/app suites and typechecks green; live UAT pending (human). |

No REQUIREMENTS.md entry exists for quick tasks; the plan's own `success_criteria` are the contract and all automated ones hold. No orphaned requirements: the plan is the only claimant, and every declared ID maps to verified implementation evidence.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| — | — | None | — | Debt-marker scan (`TBD\|FIXME\|XXX\|HACK\|PLACEHOLDER\|coming soon\|not yet implemented`) over all 21 changed implementation files returned no matches. No empty-implementation stubs: the four shader consumers carry real GLSL arithmetic, `edgeBlurUniforms` binds real values, the sweep driver computes real bars from real captures. |

### Known Out-of-Scope Pre-existing Items (not this phase's gaps)

1. **App suite: stale one-argument `onStrokeEnd(tool)` pin.** `app/src/components/physic-paint/roto/aquarelleLiftEraseContract.test.ts:118` pins `onStrokeEnd(tool)` while `AquarelleCanvasLayer.tsx:731` ships `onStrokeEnd(tool, smoothRelief)` since commit `1bf43b285` (quick 261128-pfd). The r9p commits touch neither file (neither appears in `git show --name-only d94144e78 d018ea73a 8c99b7c9b d5d6fe127`). Reproducible in isolation; 1 failed / 9918 passed overall.
2. **`watercolor-50` baseline census staleness.** 5 missing capture-only fields; the baseline was captured at `da6ddeae` (64-17) before 64-31 added the census fields. All four digests, byteLength and dimensions reproduce (0 differing). No committed baseline edited.
3. **Edge-layer scene invariant (`1 scenario invariant(s) failed` on compare exit).** Pre-existing since `be7f56bbb` (261125-kvl-01); the invariant is carried identically on both captures, so the neutral pair still reports 0 differing / 0 missing. `compare.mjs` exits non-zero on the invariant while the byte-identity substance holds.

### Human Verification Required

#### 1. Inert default (UAT row 1)

**Test:** With Edge blur 0, paint acrylic strokes on a fresh canvas.
**Expected:** The canvas and every existing acrylic stroke look exactly as before; no edge change anywhere.
**Why human:** Byte identity is proven on the probe scene, but the shipped app surface (panel defaults, presets, reopen) needs the artist's eye.

#### 2. Amount (UAT row 2)

**Test:** Set Edge blur 40 and paint a band.
**Expected:** Only the silhouette softens; interior coverage and colour untouched; a gentle falloff, not a halo.
**Why human:** Visual judgement of "gentle falloff, not a halo".

#### 3. Falloff as reach (UAT row 3)

**Test:** At Edge blur 60, sweep Edge blur falloff 0 → 100.
**Expected:** Rim-only → visibly deeper reach, monotonically, no hard band edge.
**Why human:** The probe proves monotonicity on a synthetic band; the live sweep and the absence of a hard band edge are visual.

#### 4. Live = committed (UAT row 4)

**Test:** Stroke at Edge blur 60, then end, settle, leave the frame, reopen the key (forced re-render).
**Expected:** Same edge during the gesture, after stroke end, after settle, after reopen: no pop.
**Why human:** One-snippet/four-consumer wiring is pinned; live-vs-committed pixel parity across cache/reopen is runtime visual.

#### 5. Over a committed base (UAT row 5)

**Test:** Lay a blurred stroke over existing paint.
**Expected:** No pale halo, white fringe, zebra banding or dark rim; spill is a slight symmetric bleed of a few pixels.
**Why human:** Defect classes only observable in the real compositing context.

#### 6. Undo / Redo (UAT row 6)

**Test:** One undo of a blurred stroke, then redo, sim asleep.
**Expected:** One undo restores the base exactly including the spill with the wash asleep; redo re-applies it.
**Why human:** No automated runtime test exercises undo/redo of the expanded commit rect — see `behavior_unverified_items`.

#### 7. No stall (UAT row 7)

**Test:** A long stroke at Edge blur 100.
**Expected:** The canvas does not stall.
**Why human:** Performance feel under the live tap count is a runtime observation.

#### 8. Composition (UAT row 8)

**Test:** Opacity 50 with Edge blur 40.
**Expected:** A uniform glaze with a softened edge, matching the committed result after settle.
**Why human:** Combined-knob live-vs-settled visual parity.

### Gaps Summary

No actionable gaps. All seven artifacts are present, substantive and wired; all four key links hold; the seven-bar sweep, the neutral pair, the structural gate and the watercolor baseline all pass on the final tree, with the package suite, app typecheck and package check green. The single app-suite failure and the two probe-irregularity items are confirmed pre-existing on files this phase did not touch (documented above). Truth 4 (undo/redo of the spill with the sim asleep) is present and wired but behavior-unverified by automation, and the 8 live UAT rows are pending — the phase is automated-ready until live UAT passes.

---

_Verified: 2026-11-28T21:21:10Z_
_Verifier: Claude (gsd-verifier)_
