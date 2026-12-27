---
phase: 261227-e2b-read-specs-v2-2-1-gsd-quick-prompt-09-ph
verified: 2026-12-27T11:23:06Z
status: human_needed
score: 7/7 must-haves verified
covered_files:
  - .claude/skills/efx-paint-parity-cache/SKILL.md
  - .claude/skills/efx-paint-photo-placement/SKILL.md
  - .claude/skills/efx-studio-paint/SKILL.md
  - .planning/quick/261227-e2b-read-specs-v2-2-1-gsd-quick-prompt-09-ph/261227-e2b-PLAN.md
  - .planning/quick/261227-e2b-read-specs-v2-2-1-gsd-quick-prompt-09-ph/261227-e2b-SUMMARY.md
  - app/src/components/physic-paint/engine/aquarelleLayerContract.test.ts
  - app/src/components/physic-paint/roto/physicsPaintPhotoPlacementBake.test.ts
  - app/src/components/physic-paint/roto/physicsPaintPhotoPlacementBake.ts
  - app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.photoBake.test.ts
  - app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.ts
  - packages/efx-watercolor/probe/medium-engine/baselines/photo-blend.json
  - packages/efx-watercolor/probe/medium-engine/harness.test.ts
  - packages/efx-watercolor/probe/medium-engine/probe.ts
  - packages/efx-watercolor/probe/medium-engine/run.mjs
  - packages/efx-watercolor/src/adapter/engineAdapter.ts
  - packages/efx-watercolor/src/bake/aquarelleBake.photoBase.test.ts
  - packages/efx-watercolor/src/bake/aquarelleBake.ts
  - packages/efx-watercolor/src/playground/Engine.ts
  - packages/efx-watercolor/src/playground/blender.test.ts
  - packages/efx-watercolor/src/playground/relief.test.ts
  - packages/efx-watercolor/src/playground/shaders.ts
  - packages/efx-watercolor/src/playground/underlayPickup.test.ts
covered_digest: "v5:sha256:56846dba28c0f13fecb59ebadb5310a3653b5b16fd3ef54b20c6326b3151e805"
behavior_unverified: 0
overrides_applied: 0
human_verification:
  - test: "Place a photo on the current key (Reference Paint) and draw a Blend stroke over it"
    expected: "the photo's colours are picked up and re-deposited — locally blended, with the brush's tip and relief; the photo stays visible outside the stroke"
    why_human: "Visual appearance and live Studio interaction with a real photo placement — requires the artist's eye (SPEC acceptance row 1)"
  - test: "Use a Medium brush over the same photo"
    expected: "unchanged — the brush paints its own colour (no photo pickup; 261220-f3y)"
    why_human: "Visual check of a live brush stroke over a photo frame (SPEC acceptance row 2)"
  - test: "Undo / redo, forced re-render, bake, Play Script on the Blend-over-photo frame"
    expected: "the same result — live = committed"
    why_human: "Live UI round-trip through the Studio committed frame, forced re-render and Play Script bake (SPEC acceptance row 3); automated digest parity is already pinned by the probe"
  - test: "Draw a Blend stroke on plain paper / a painted canvas (no photo)"
    expected: "unchanged — blank stays blank, the painted pickup as today"
    why_human: "Live regression check of the unchanged blank-sheet / painted pickup path (SPEC acceptance row 4)"
  - test: "Record a Blend stroke before the photo placement, then place the photo"
    expected: "does not pick the photo up"
    why_human: "Live ordering check of script position vs the photo placement (SPEC acceptance row 5)"
---

# Phase 261227-e2b: Blend over a projected photo — Verification Report

**Phase Goal:** Read SPECS/v2.2.1/GSD-QUICK-PROMPT-09-photo-blend-projected-photo.md and implement it exactly. On a frame whose script holds a photo placement (AquarellePhotoEvent), the pigment-free Blend stroke (Quick 08) reads the photo placement as its pickup canvas: the underlay base conversion runs and the base carrier pickup is active for the Blend stroke only (261220-f3y stays byte-identical for every pigment-bearing brush); the Blend deposits the picked-up photo colours through the shipped convex lerp; live = committed — the bake binds the photo placement's base raster at its script position; no new payload field; probe + skills updated.
**Verified:** 2026-12-27T11:23:06Z
**Status:** human_needed
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | Live selector (stroke-scoped): `convertUnderlay()` converts the underlay base on any frame with an underlay texture (the `underlayPickup === false` release/return gate is gone); `basePickupActive()` returns `underlayTex != null && underlayBase != null && (underlayPickup !== false \|\| dabBlend === true)` — pigment dabs on a photo frame select the non-base path, a Blend dab selects the base carrier/gather programs | ✓ VERIFIED | `packages/efx-watercolor/src/playground/Engine.ts:2574-2576` (selector literal), `:2598-2609` (`convertUnderlay` — only the null guard, no `underlayPickup === false` gate), `:2640-2641` (`underlayPickup` stored before `convertUnderlay`), `:5131` (`this.dabBlend = s.tool === 'blender'` per dab). Pins in `underlayPickup.test.ts:243, 795-826, 829-879` (selector literal, convert slice, prototype table: photo base converts + pigment false/Blend true). Probe `pigmentControl` row: digests `a003f2a9` equal with and without the photo base |
| 2 | Live Blend guard: private `photoBaseBound()` (`underlayTex != null && underlayBase != null && underlayPickup === false`) widens the Blend guard so a Blend stroke over an untouched photo frame runs and deposits picked-up photo colours through the shipped convex lerp, never additive, blank stays blank | ✓ VERIFIED | `Engine.ts:2585-2587` (`photoBaseBound`), `:5144` — `if (blend && (!isSurfaceBristleResponse(this.brush) \|\| P.blendStrength <= 0 \|\| !(this.hasPaint \|\| this.wetPeak > 0 \|\| this.photoBaseBound()))) break;`. Pins `blender.test.ts:78-79` (BLEND_GUARD literal) + guard-position pin; `underlayPickup.test.ts` photoBaseBound table. Probe fresh run: `blendOverPhoto` live digest `7f5d6497` == bake digest, red rect redShare 0.9996, blue rect blueShare 0.7137, far-blank rect all 0 |
| 3 | Ignore paint mask OFF on a photo base: `bindGather` binds `uPhotoBase = photoBaseBound() ? 1 : 0` next to `uBlendIgnoreMask`; the 18 gate-bearing base consumers read the `uPhotoBase`-weighted union blank-paper gate; `baseUnionGate`/`baseUnionTarget` keep the unweighted h8y union; `uPhotoBase` 0 reduces the gate bit-exact; non-base blank-gate literal still occurs exactly 3 times | ✓ VERIFIED | `Engine.ts:6612-6616` (`uPhotoBase` bound right after `uBlendIgnoreMask`); `shaders.ts:4623-4627` (`applyGatherBase` splices `uniform float uPhotoBase;` after `uniform sampler2D uBaseB;`), `:4674-4699` (`photoBlankGate` weighted literal composed into `baseUnionGate`/`baseUnionTarget`; union strings unchanged), `:4704-4738` (18 gate-bearing consumers: 6 deposit × baseUnionGate + 6 cover + 6 coverLayer × baseUnionTarget; relief/marker base consumers pass through neither). Blank-gate literal count in `shaders.ts` = 3 (lines 2259, 2412, 3010). Pins `underlayPickup.test.ts:443, 553-579` (PHOTO_BLANK_GATE in 18, uPhotoBase in 30 base consumers, absent in neutral gathers/consumers), `blender.test.ts:357-366` (PHOTO_BASE_BIND after uBlendIgnoreMask, neutral gather no uPhotoBase). 74 targeted tests pass |
| 4 | Bake: optional `AquarelleBakeOptions.photoBaseRaster` bound through new `setUnderlay` adapter seam at the photo placement's script position before the following stroke replays (Blend-scoped selection is the engine's); active placements composited cumulatively; a Blend recorded before the placement never picks it up; paintSeedVariation replay clears then re-binds after `resetSheet`; missing seam fails closed with reason `'failed'` | ✓ VERIFIED | `aquarelleBake.ts:262-268` (option), `:643-653` (seam typing), `:671-674` / `:1431-1434` (fail-closed precondition `photoBaseRaster needs the setUnderlay adapter seam` → `{ok:false, reason:'failed'}`), `:687-689` / `:1466-1468` (clear at bake start), `:956-976` (cumulative `photoBaseBeforeStroke` map), `:1083-1093` (`bindPhotoBase`, bound counter before null check), `:1120-1128` (timed zero-point stroke binds — WR-01 fix 1466a53f6), `:1140-1145` (timed first-feed bind), `:1169-1186` (fallback per-entry bind), `:1259-1270` (ON replay clears after `resetSheet`, fresh `{bound:0}`), `:1496-1517` (legacy bind). `engineAdapter.ts:727-737` (`setUnderlay` extension seam, guarded on disposed/engine; host `EngineAdapter` interface in `packages/efx-paint-host` untouched — not in diff). `aquarelleBake.photoBase.test.ts` 12 tests pass (ordering, cumulative, pre-placement, trailing, fallback, timed, zero-point regression, replay reset, fail-closed, throw, null, absent-option). Probe `beforePlacement` row: rasterCalls 0, digest equals blank `4bec9dc5` |
| 5 | App: `createAquarellePhotoBaseRaster` in `physicsPaintPhotoPlacementBake.ts` renders active placement(s) through the shipped stamp pipeline over a white sheet (all-normal one pass `composeStampBytes` → `combinePhotoUnderSheetPixels`; non-normal sequential `composeSingleStamp`); Play Script controller wires it as `photoBaseRaster` into both `bakeAquarelleScript` and `bakeAquarelleEventsToFrame` | ✓ VERIFIED | `physicsPaintPhotoPlacementBake.ts:763-818` (`createAquarellePhotoBaseRaster`: invalid size → null fn; empty resolved → null; white 255 sheet; normal fast path; sequential non-normal; `createImageData`+`putImageData`; catch → null; relief/occlusion nulls). `physicsPaintRotoPlayScriptController.ts:2713-2716` + `:2738` (`photoBaseRaster: createAquarellePhotoBaseRaster({ resolveImage: resolvePhotoImage }, size)`), `:4366-4369` + `:4382` (`... input.size`), shared `resolvePhotoImage` closure. App tests: `physicsPaintPhotoPlacementBake.test.ts` (68), `physicsPaintRotoPlayScriptController.photoBake.test.ts` (2), `aquarelleLayerContract.test.ts` (33) all pass; `pnpm --dir app exec tsc --noEmit` clean |
| 6 | Probe: `photo-blend` scenario measures Blend-over-photo colour position (picked-up photo colour lands under the stroke, far blank stays zero), live-vs-bake digest equality and the pigment no-pickup control; `baselines/photo-blend.json` produced by run.mjs only; blender, neutral-identity, watercolor-50 and every other baseline stay byte-identical | ✓ VERIFIED | `probe.ts:17163-17483` (synthetic red/blue band canvas, live arm `adapter.setUnderlay(photoCanvas, false)` + fallback replay + isAwake settle, bake arm with `photoBaseRaster`, pigment control with/without photo base, before-placement control, thresholds, `pass` = AND of rows); `run.mjs` diff (usage comment, usage string `|tooth-burial\|blender\|photo-blend]`, guard, message, 512 default sheet). Independent rerun of `run.mjs --gate photo-blend --scenario photo-blend` + `compare.mjs photo-blend`: PASS 12/12, `pass: true`, rows all pass, live digest == bake digest `7f5d6497`, pigment digests equal `a003f2a9`, beforePlacement rasterCalls 0 / equals blank `4bec9dc5`. `git diff --name-status dd2c6b29b..HEAD -- baselines` = only `A photo-blend.json` (all other baselines byte-identical). `harness.test.ts` 254 tests pass (new photo-blend describe pins registration, baseline shape, thresholds `toEqual`, evidence) |
| 7 | Docs and close-out: the three skills name the photo-base pickup law and the `photoBaseRaster` seam; the full gate set is green; SUMMARY records the 5 SPEC live-UAT rows verbatim as PENDING and the measured thresholds | ✓ VERIFIED | Skills: `efx-studio-paint/SKILL.md:189-190, 262-282` + description keywords (`photo placement pickup canvas, photoBaseBound, uPhotoBase, photoBaseRaster, basePickupActive`), `efx-paint-parity-cache/SKILL.md:42-48`, `efx-paint-photo-placement/SKILL.md:91-103`; description lengths 1190 / 1315 / 1331 (< 1536 cap). `aquarelleLayerContract.test.ts` diff is comment-only, pinned literals untouched (33 tests pass). `SUMMARY.md:355-359` carries the 5 SPEC acceptance rows verbatim, each PENDING; thresholds table + margins recorded (`SUMMARY.md:255-266`). Verified green myself: package `check`, 74 targeted package tests, harness 254, 103 app tests, app tsc, photo-blend probe compare. Executor-reported green (not re-run: full app vitest, cargo — no Rust file touched) |

**Score:** 7/7 truths verified

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `packages/efx-watercolor/src/playground/Engine.ts` | stroke-scoped selector, photoBaseBound, convert decoupling, widened guard, uPhotoBase bind | ✓ VERIFIED | Lines 2574-2587, 2598-2609, 5144, 6612-6616 |
| `packages/efx-watercolor/src/playground/shaders.ts` | uPhotoBase splice + weighted gate in 18 consumers | ✓ VERIFIED | Lines 4623-4738; blank-gate literal count 3 |
| `packages/efx-watercolor/src/adapter/engineAdapter.ts` | setUnderlay extension seam | ✓ VERIFIED | Lines 335, 731-737; guarded, forwards to engine.setUnderlay |
| `packages/efx-watercolor/src/bake/aquarelleBake.ts` | photoBaseRaster option + script-position bind + replay reset + fail-closed | ✓ VERIFIED | Lines 262-268, 671-689, 956-976, 1083-1093, 1120-1186, 1259-1270, 1431-1434, 1466-1517 |
| `packages/efx-watercolor/src/bake/aquarelleBake.photoBase.test.ts` | new bake test (12 cases incl. WR-01 regression) | ✓ VERIFIED | 502 lines, 12 tests pass |
| `packages/efx-watercolor/probe/medium-engine/baselines/photo-blend.json` | recorded from run.mjs only | ✓ VERIFIED | 190 lines, 4429 bytes; matches fresh probe capture on all 12 compare fields |
| `app/src/components/physic-paint/roto/physicsPaintPhotoPlacementBake.ts` | createAquarellePhotoBaseRaster | ✓ VERIFIED | Lines 763-818, substantive pipeline reuse |
| `app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.ts` | photoBaseRaster in both bake builders | ✓ VERIFIED | Lines 2713-2716/2738 and 4366-4369/4382 |
| `.planning/quick/261227-e2b-.../261227-e2b-SUMMARY.md` | measured thresholds + 5 UAT rows PENDING | ✓ VERIFIED | Lines 255-266, 355-359 |

**Artifacts:** 9/9 verified

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|----|--------|---------|
| `Engine.ts` | `shaders.ts` | `basePickupActive()` selects `bristleCarrierBaseFS`/`bristleGatherBase*`/`bristleCanvasBaseFS`; `bindGather` binds `uPhotoBase` next to `uBlendIgnoreMask`; 18 gate consumers read it | ✓ WIRED | `Engine.ts:6024, 6124, 6238, 6269, 6519, 6737-6749` all call the selector; `:6616` binds uPhotoBase; shaders consume it in `photoBlankGate` |
| `aquarelleBake.ts` | `engineAdapter.ts` | `options.photoBaseRaster` → `seams.setUnderlay(raster, false)` at the placement's script position; `setUnderlay(null)` at bake start and after ON resetSheet | ✓ WIRED | `aquarelleBake.ts:1092, 688, 1262, 1467, 1517`; `engineAdapter.ts:731-737`; exercised end-to-end by the probe bake arm (rasterCalls 1, live == bake digest) |
| `physicsPaintRotoPlayScriptController.ts` | `physicsPaintPhotoPlacementBake.ts` | `photoBaseRaster: createAquarellePhotoBaseRaster({ resolveImage: resolvePhotoImage }, size \| input.size)` in `bakeAquarelleScript` and `bakeAquarelleEventsToFrame` | ✓ WIRED | Lines 2738 and 4382; import line 56; shared `resolvePhotoImage` closure; pinned by `photoBake.test.ts` |
| `probe.ts` | `baselines/photo-blend.json` | photo-blend capture recorded into baseline and checked by run.mjs/compare.mjs/harness | ✓ WIRED | Fresh probe rerun PASS 12/12; harness pins the baseline shape and thresholds; `photoBlendReport` spread at `probe.ts:18003, 18049` |

**Wiring:** 4/4 connections verified

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
|----------|---------------|--------|--------------------|--------|
| `createAquarellePhotoBaseRaster` (producer chain) | out transmittance bytes | `resolvePlacements` → `composeStampBytes`/`composeSingleStamp` → `combinePhotoUnderSheetPixels` over a white sheet | Yes — probe bake arm consumes it through the real adapter seam and its digest equals the live digest `7f5d6497` | ✓ FLOWING |
| `bindPhotoBase` (bake chain) | pending placements → raster | `photoBaseBeforeStroke` cumulative map built from the event walk → `photoBaseRaster(pending)` → `setUnderlay(raster, false)` | Yes — 12 unit tests + probe rows | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| photoBase bake laws (ordering/cumulative/replay/fail-closed/zero-point) | `pnpm --dir packages/efx-watercolor exec vitest run src/bake/aquarelleBake.photoBase.test.ts` | 12 passed | ✓ PASS |
| stroke-scoped selector + f3y pins + Blend guard + uPhotoBase gate pins | `pnpm --dir packages/efx-watercolor exec vitest run src/playground/underlayPickup.test.ts src/playground/blender.test.ts` | 27 + 35 passed | ✓ PASS |
| probe harness pins (closed lists, baseline shape, evidence) | `pnpm --dir packages/efx-watercolor exec vitest run probe/medium-engine/harness.test.ts` | 254 passed | ✓ PASS |
| package type check | `pnpm --dir packages/efx-watercolor run check` | exit 0 (no output) | ✓ PASS |
| app touched tests | `pnpm --dir app exec vitest run` (3 touched files) | 68 + 2 + 33 = 103 passed | ✓ PASS |
| app type check | `pnpm --dir app exec tsc --noEmit` | clean | ✓ PASS |
| probe photo-blend gate, independent rerun | `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate photo-blend --scenario photo-blend && node ... compare.mjs photo-blend` | PASS — all 12 fields equal; rows blendOverPhoto / pigmentControl / beforePlacement all pass; live == bake `7f5d6497`; far-blank 0 | ✓ PASS |
| baselines unchanged except photo-blend | `git diff --name-status dd2c6b29b..HEAD -- packages/efx-watercolor/probe/medium-engine/baselines` | `A photo-blend.json` only | ✓ PASS |
| non-base blank-gate literal count | `grep -c` over shaders.ts | 3 | ✓ PASS |

### Probe Execution

| Probe | Command | Result | Status |
| ----- | ------- | ------ | ------ |
| `photo-blend` scenario | `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate photo-blend --scenario photo-blend` then `node .../compare.mjs photo-blend` | bake 2653 ms; digests paper `2ef0cde0`, transparent `72bd70df`, white `97c0dc09`, pigment `44e9fa5b`; compare PASS 12/12 | ✓ PASS |

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|-------------|-------------|--------|----------|
| e2b-01 | Task 1 | live stroke-scoped base pickup selector + convert decoupling + f3y pins rewritten | ✓ SATISFIED | Engine.ts 2574-2576 / 2598-2609; underlayPickup.test.ts; probe pigmentControl |
| e2b-02 | Task 1 | Blend guard widening via photoBaseBound | ✓ SATISFIED | Engine.ts 2585-2587, 5144; blender.test.ts BLEND_GUARD; probe blendOverPhoto |
| e2b-03 | Task 1 | uPhotoBase uniform + Ignore-paint-mask-OFF weighted gate in 18 base consumers | ✓ SATISFIED | Engine.ts 6616; shaders.ts 4623-4738; underlayPickup.test.ts 553-579 |
| e2b-04 | Task 2 | adapter setUnderlay seam + bake photoBaseRaster ordering / cumulative / replay reset / fail-closed / legacy + progressive + new bake test | ✓ SATISFIED | aquarelleBake.ts; engineAdapter.ts 731-737; aquarelleBake.photoBase.test.ts (12) |
| e2b-05 | Task 2 | app createAquarellePhotoBaseRaster + controller wiring into both bake entry points | ✓ SATISFIED | physicsPaintPhotoPlacementBake.ts 763-818; controller 2738 / 4382; app tests + tsc |
| e2b-06 | Task 3 | probe photo-blend scenario + baselines/photo-blend.json + harness pins + neutral-identity / blender unchanged | ✓ SATISFIED | probe.ts 17163-17483; fresh probe PASS; harness 254; baselines diff |
| e2b-07 | Task 3 | skill docs + layer-contract comment rewrite + full gate set + SUMMARY.md with 5 SPEC UAT rows PENDING | ✓ SATISFIED (automated) | 3 skills; comment-only contract diff; SUMMARY 355-359 PENDING; live UAT is the human items below |

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| — | — | None — no debt markers (`TBD`/`FIXME`/`XXX`) in any phase-modified file; no stub/placeholder; no console-only handlers; no /blender/i in new shader text (pin green) | — | — |

Code review (`261227-e2b-REVIEW.md`) found 1 warning (WR-01: zero-point stroke after a photo placement swallowed the timed-path bind) — fixed in commit `1466a53f6` (`aquarelleBake.ts:1120-1128`) with a regression pin (`aquarelleBake.photoBase.test.ts:323`, 12 tests passing). The 2 info findings (IN-01 duplicate event walk, IN-02 duplicate stamp orchestration) are non-blocking duplication notes.

### Human Verification Required

#### 1. Blend over a projected photo (SPEC row 1)
**Test:** Place a photo on the current key (Reference Paint) and draw a Blend stroke over it.
**Expected:** the photo's colours are picked up and re-deposited — locally blended, with the brush's tip and relief; the photo stays visible outside the stroke.
**Why human:** Visual appearance and live Studio interaction with a real photo placement — requires the artist's eye.

#### 2. Medium brush over the same photo (SPEC row 2)
**Test:** Use a Medium brush over the same photo.
**Expected:** unchanged — the brush paints its own colour (no photo pickup; 261220-f3y).
**Why human:** Visual check of a live brush stroke over a photo frame.

#### 3. Undo / redo, forced re-render, bake, Play Script (SPEC row 3)
**Test:** Undo / redo, forced re-render, bake, Play Script on the Blend-over-photo frame.
**Expected:** the same result — live = committed.
**Why human:** Live UI round-trip through the Studio committed frame, forced re-render and Play Script bake; automated digest parity is already pinned by the probe.

#### 4. Blend on plain paper / painted canvas (SPEC row 4)
**Test:** Draw a Blend stroke on plain paper / a painted canvas (no photo).
**Expected:** unchanged — blank stays blank, the painted pickup as today.
**Why human:** Live regression check of the unchanged blank-sheet / painted pickup path.

#### 5. Blend recorded before the photo placement (SPEC row 5)
**Test:** Record a Blend stroke before the photo placement, then place the photo.
**Expected:** does not pick the photo up.
**Why human:** Live ordering check of script position vs the photo placement.

### Gaps Summary

**No automated gaps found.** All 7 must-have truths, all 9 artifacts and all 4 key links verified against the codebase and by independent test/probe reruns. The executor's claims (covered digest, 12-test bake suite, 254-test harness, probe 12/12) reproduce.

Non-blocking notes (not gaps):
- Deviation 2 (Blend probe row uses `blendStrength: 100`) was measurement-driven (at 50 the blue band measured blueShare 0.3536 < dominance); thresholds are ~half the measured evidence (red 15352.86 vs min 7000; blue 105400.30 vs min 50000; pigment 88681.79 vs min 40000) — not loosened to pass.
- Pre-existing unrelated app vitest failures (2 allow-listed files) and stale `baselines/red-over-blue-50.json` were not touched.

The 5 SPEC live-UAT acceptance rows are PENDING (artist sign-off) — automated verification is not live UAT.

---

_Verified: 2026-12-27T11:23:06Z_
_Verifier: Claude (gsd-verifier)_
