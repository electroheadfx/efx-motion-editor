---
phase: 261221-fte
verified: 2026-12-21T12:06:59Z
status: human_needed
score: 5/5 must-haves verified
covered_files:
  - ".claude/skills/efx-paint-emboss-light/SKILL.md"
  - ".claude/skills/efx-paint-solid-bristle/SKILL.md"
  - ".claude/skills/efx-paint-solid-bristle/references/seams-and-files.md"
  - ".claude/skills/efx-paint-solid-bristle/references/surface-law.md"
  - ".claude/skills/efx-paint-solid-bristle/references/verification-gates.md"
  - ".planning/quick/261221-fte-read-specs-v2-2-1-gsd-quick-prompt-01-pr/261221-fte-PLAN.md"
  - ".planning/quick/261221-fte-read-specs-v2-2-1-gsd-quick-prompt-01-pr/261221-fte-SUMMARY.md"
  - "app/src/components/physic-paint/physicsPaintStudio.css"
  - "app/src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts"
  - "app/src/components/physic-paint/view/PhysicsPaintTopBar.test.ts"
  - "app/src/components/physic-paint/view/PhysicsPaintTopBar.tsx"
  - "app/src/components/physic-paint/view/RightPanelLightTab.tsx"
  - "app/src/components/physic-paint/view/aquarelleBrushDefaults.test.ts"
  - "app/src/components/physic-paint/view/aquarelleParamVisibility.test.ts"
  - "app/src/components/physic-paint/view/aquarelleParamVisibility.ts"
  - "app/src/components/physic-paint/view/aquarelleRecordState.sessionMemory.test.ts"
  - "app/src/components/physic-paint/view/aquarelleToolFamily.test.ts"
  - "app/src/components/physic-paint/view/brushGroupMedium.test.ts"
  - "app/src/components/physic-paint/view/physicsPaintRightPanelModuleGate.test.ts"
  - "app/src/components/physic-paint/view/physicsPaintRightPanelPaperSingleHome.test.ts"
  - "app/src/stores/aquarelleBrushResponses.test.ts"
  - "packages/efx-watercolor/probe/medium-engine/harness.test.ts"
  - "packages/efx-watercolor/probe/medium-engine/probe.ts"
  - "packages/efx-watercolor/src/playground/Engine.ts"
  - "packages/efx-watercolor/src/playground/brushes.test.ts"
  - "packages/efx-watercolor/src/playground/brushes.ts"
  - "packages/efx-watercolor/src/playground/coverageLifecycle.test.ts"
  - "packages/efx-watercolor/src/playground/edgeBlur.test.ts"
  - "packages/efx-watercolor/src/playground/motionLayer.test.ts"
  - "packages/efx-watercolor/src/playground/relief.test.ts"
  - "packages/efx-watercolor/src/playground/scattering.test.ts"
  - "packages/efx-watercolor/src/playground/shaders.test.ts"
  - "packages/efx-watercolor/src/playground/shaders.ts"
  - "packages/efx-watercolor/src/playground/solidMarker.test.ts"
covered_digest: "v4:sha256:c688b94e2b58fae960ddceb89a511704a02637be39a2dd2412b2521ab740198f"
behavior_unverified: 0
overrides_applied: 0
human_verification:
  - test: "Pen, LIGHT pressure, Medium response over a bump (live Studio)"
    expected: "The bump is planed; the stroke leaves its thin own slab (λ → max where pressure is light)"
    why_human: "Artist visual judgment of the live Studio look — headless probe and unit pins cannot judge the visible result"
  - test: "Pen, HARD pressure (live Studio)"
    expected: "Thickness adds — the additive path (stacking as before)"
    why_human: "Visual look judgment on live canvas"
  - test: "One stroke, pressure ramp light → hard → light (live Studio)"
    expected: "The replace level progresses along the stroke (replace → stack → replace); no steps, no seam"
    why_human: "Continuous-stroke visible progression — only an artist can judge seamlessness"
  - test: "Mouse fast stroke over a bump (live Studio)"
    expected: "The bump is planed (λ → max)"
    why_human: "Live pointer feel / visible look"
  - test: "Mouse slow stroke (live Studio)"
    expected: "Additive — today's look"
    why_human: "Comparison against the shipped look"
  - test: "Mouse slow → fast ramp (live Studio)"
    expected: "The drive progresses along the stroke"
    why_human: "Live pointer feel / visible progression"
  - test: "Opacity < 100, Edge blur > 0 (open layer) — live + committed + re-render"
    expected: "live = committed: the per-texel weight survives merge pass 3 and the live reliefAt"
    why_human: "Live vs committed visual parity on the open-layer path (probe screen digests are recorded as evidence only)"
  - test: "Cmd+drag (live Studio)"
    expected: "Relief softening unchanged (signed relief dig untouched)"
    why_human: "Live gesture regression check"
  - test: "Old recorded stroke / undo-redo / re-render"
    expected: "Absent key = 0 → byte-identical; replay parity"
    why_human: "Re-render parity on an old recorded stroke with a user-side script"
  - test: "UI (live Studio)"
    expected: "No Replace row in the top bar; the Render tab shows Replace (0..100, default 100, Medium context only); Watercolor context unchanged"
    why_human: "Live layout / interaction verification"
  - test: "Emboss 0 (live Studio)"
    expected: "Replace inert (the erode stays inside if (reliefAmount > 0))"
    why_human: "Live visual regression check"
---

# Phase 261221-fte: Light-touch progressive Replace (pressure / pointer-speed owns λ) Verification Report

**Phase Goal:** Read SPECS/v2.2.1/GSD-QUICK-PROMPT-01-pressure-replace.md and implement it exactly (revision 2026-12-21: inverted pressure + mouse speed). Scope: light-touch progressive Replace — per-dab λ = P.reliefReplace × lightness where lightness = 1 − clamp(pen pressure) for a pen (light → replace, hard → stack) and speedDrive on a dedicated ~0.15 s speed EMA for mouse/touch (fast → replace, slow → stack; anchors LO 1.0 / HI 4.0 doc-heights/s; NOT simPressure, NOT sizePr); the Replace top-bar row removed and re-seated as a `Replace` row in the Render tab (Brush & tip, 0..100, canonical reliefReplace, Medium context only); canonical key stays the per-brush max in AQUARELLE_GLOBAL_KEYS + BRUSH_PRESETS Medium responses set reliefReplace 100; the layer merge pass 3 + live reliefAt carry a per-texel weight (live = committed exact, display budget 11/15/12/16); probe rows for the pressure ramp + speed rows; skill docs. No new shader family, no sampler over 16 TU.
**Verified:** 2026-12-21T12:06:59Z (HEAD `73f279d99c231241f11b0949b07eb1013b2c5911`, 3 code commits after plan `35446e69a`)
**Status:** human_needed
**Re-verification:** No — initial verification (no previous VERIFICATION.md)

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
| --- | --- | --- | --- |
| 1 | Per-dab lightness drive: `stamp()` uses `const replace = P.reliefReplace * s.replaceDrive;`; `processInput` computes pen (`q.p >= 0`) `1 - clamp(q.p, 0, 1)` (inverted) and mouse (`q.p < 0`) `speedDrive(s.replaceSpeed)` on a dedicated ~0.15 s EMA (`REPLACE_SPEED_SMOOTHING = 1 / 0.15`), anchors LO 1.0 / HI 4.0 linear; first sample `replaceSpeed = 0` / `1 - clamp(q.p)` : 0; `HeldDab` snapshots/restores `replaceDrive`; never `simPressure` / `sizePr`; `s.speed` (0.6/s) pressure law untouched | ✓ VERIFIED | `Engine.ts` L559-563 constants, L624-627 `speedDrive`, L463-464 Stroke fields, L3921-3922 first sample, L3947 `replaceSpeed` EMA strictly after L3946 `s.speed` EMA, L3960 per-sample drive, L4082 snapshot / L4181+4207 restore, L4594 `const replace = P.reliefReplace * s.replaceDrive;` inside the owk erode gate L4715-4724; `relief.test.ts` drive pins (37 tests) pass; probe penRamp end {peak 0.005027, mean 0.0006842} > start {peak 0.0007687, mean 0.0001515}; speed sweep 0.5 / 1 byte-identical to zero-ceiling twins, 3 / 5 erode, 5 < 3 |
| 2 | `P.reliefReplace` stays the per-brush MAX: canonical `reliefReplace` 0..100 (engine = canonical/100), canonical default 0 (params/mediums untouched); `BRUSH_PRESETS` sets `reliefReplace: 100` on the eight Medium surface bags and the pen preset stays 0; absent key = additive identity; recorded bag carries the ceiling through `AQUARELLE_GLOBAL_KEYS` + `toEngineParams` | ✓ VERIFIED | `brushes.ts` eight bags at 100 (L631, 660, 684, 710, 735, 759, 798, 826: bristle-round, bristle-acrylic, bristle-impasto-soft, bristle-impasto-hard, bristle-chalk, bristle-fiber-soft, bristle-solid, bristle-solid-paint), pen L856 stays 0; `params.ts` untouched (`reliefReplace: 0` L173, `clamp01(num/100)` L292); `mediums.ts` untouched; `AQUARELLE_GLOBAL_KEYS` includes `reliefReplace` (`aquarelleRecordState.ts` L200, plus L116/230/497/1183); probe ratios pair/lone 1.997 / 1.002 / 1.000, peaks ordered 0 > 50 > 100, absent-key digest 0x754b7818 stats JSON-equal row 0 and repaint digest 0x3c0715de |
| 3 | Layer per-texel replace weight (live = committed = re-render EXACT): `layerFilm` / `motionFilm` attachment 0 is `[HALF_FLOAT_RG, …]`; `bristleCoverLayerFS` declares `uniform float uReplaceW;` and writes `o0 = vec4(target, uReplaceW * target, 0.0, a);`; `strokeLayerMotionFilmFS` writes `replaceB = mlbFieldY(uCoverR, uv)` (`o0 = vec4(coverB, replaceB, 0.0, 0.0)`); `slbReplaceW` / `layerReplaceW = clamp(lateralWeight(uEdgeFade) * slbReplaceW(uCoverL, uv), 0.0, 1.0)` feed both `strokeLayerReliefFS` arms `(1.0 - layerReplaceW(uv))` and the live `reliefAt` `(1.0 - layerReplaceW)`; scalar `uLayerReplace` + both Engine binds removed; `bristleInk`/`bristleLayerInk` take `replace` and bind `gl.uniform1f(c.u.uReplaceW!, replace);`; no new sampler, budget 11/15/12/16 | ✓ VERIFIED | `Engine.ts` L1402 / L1527 RG attachment 0, L6066 `uReplaceW` bind, attachment-0 blend ONE / ONE_MINUS_SRC_ALPHA (L6071); `shaders.ts` L2549-2563 `slbReplaceW`, L2636-2656 `mlbFieldY`, L2691-2693 `layerReplaceW`, L2745-2747 motion film, L2801 + L2832 cover layer FS, L2965 / L2968 relief arms, L3438 / L3469 / L3488 live arm; `uLayerReplace` absent from Engine (grep) and shader sources; every legacy `.x` read unchanged (`slbCover`, `slbMask`, `slbProduct`, `mlbField`, `mlbProduct` read `.x`); `decalNormal.test.ts` budget pin 11/15/12/16 passes; probe layerPair0.peak 0.012123 > layerPair100.peak 0.000493 > 0, layerSwitchDigest 0xa714eaa4 == layerPair100Digest, switch + replay digests equal all 7 rows |
| 4 | UI: `reliefReplace` row leaves `AQUARELLE_PARAM_ROWS`, the `physics-aquarelle-relief-replace` top-bar slider and its CSS hide tiers (900 / 765) are removed; a `Replace` row 0..100 (mixed case, Medium/acrylic only, default 100 from the bag) lands in `RightPanelLightTab.tsx` Brush & tip beside Pressure size (between Pressure size and Tip blur), writing canonical `reliefReplace` through `setAquarelleParam` / `commitAquarelleSelectionParam`; Watercolor context silent; `AQUARELLE_GLOBAL_KEYS` + record state keep the key | ✓ VERIFIED | `aquarelleParamVisibility.ts` row removed (22 rows header, key list has no reliefReplace); `PhysicsPaintTopBar.tsx` gate + slider removed (grep: no `relief-replace`); `physicsPaintStudio.css` hide tiers keep only emboss; `RightPanelLightTab.tsx` L51 `replaceRowVisible = activeTool !== 'lift' && activeTool !== 'water' && (selectedMedium ?? DEFAULT_MEDIUM_ID) === 'acrylic'`, row L141-158 `SliderStepper studioBar` label/ariaLabel `Replace`, step 1, 0..100, precision 0, between Pressure size (L126) and Tip blur (L160), canonical writers; app tests 295 passed across 11 files incl. the new Render-tab pins |
| 5 | Probe + gates: pair rows at zero pen pressure (`straightLine(y, 0)`), pen-pressure ramp row, pointer speed sweep at 0.5 / 1 / 3 / 5 doc-heights/s (mouse `q.p = -1`), `solidLandingParams` pins `reliefReplace: 0`; neutral-identity PASS; package suite, app suite, app tsc; skill docs updated; SUMMARY lists the 11 pending live UAT rows | ✓ VERIFIED | Probe re-run at HEAD: `relief-replace-pair` MEDIUM-ENGINE CAPTURED 2048x2048 (13.3 s); harness 238 passed; `neutral-identity` re-run + compare PASS (12 fields equal); package suite re-run 66 files / 1620 passed \| 8 skipped; `pnpm --dir packages/efx-watercolor run check` exit 0; `pnpm --dir app exec tsc --noEmit` exit 0; app touched test files 11 files / 295 tests pass. **Note:** the FULL app suite has 3 failing files — 2 pre-existing, unrelated (9 tests in `PhysicsPaintReferenceGhost.test.ts` + `projectIoFailureDialog.test.ts`, files and sources untouched by the diff, neither imports a changed file, logged in `deferred-items.md`) and 1 flaky 20 s timeout in `physicPaintBridge.test.ts` (63-05 brush-tip realm channels) that passes in isolation (27 passed). Skill docs (emboss-light + solid-bristle SKILL.md + surface-law / seams-and-files / verification-gates) rewritten to the shipped law (diff inspected); SUMMARY lists the 11 pending live UAT rows naming live / committed / re-render surfaces |

**Score:** 5/5 truths verified (0 present, behavior-unverified)

### Required Artifacts

| Artifact | Expected | Status | Details |
| --- | --- | --- | --- |
| `packages/efx-watercolor/src/playground/Engine.ts` | Drive constants, `speedDrive`, Stroke/HeldDab drive fields, per-sample drive, `const replace = P.reliefReplace * s.replaceDrive`, RG film attachment 0, `uReplaceW` bind, scalar binds removed | ✓ VERIFIED | 6746 lines; all edits inspected in diff; wired into `stamp()` and `bristleLayerInk` |
| `packages/efx-watercolor/src/playground/shaders.ts` | `slbReplaceW`, `mlbFieldY`, `layerReplaceW`, uReplaceW, RG o0, `(1.0 - layerReplaceW)` in both relief arms + live reliefAt, `uLayerReplace` removed | ✓ VERIFIED | 4394 lines; helpers in scope in every consumer (`STROKE_LAYER_BLUR` included in `strokeLayerReliefFS` and `displaySource(true)`); no new shader export / sampler |
| `packages/efx-watercolor/src/playground/brushes.ts` | 8 Medium bags `reliefReplace: 100`, pen 0 | ✓ VERIFIED | 894 lines; diff shows exactly 8 bag edits; pen L856 = 0 |
| `app/src/components/physic-paint/view/aquarelleParamVisibility.ts` | `reliefReplace` row removed | ✓ VERIFIED | 365 lines; keys list has no reliefReplace; 22-row header |
| `app/src/components/physic-paint/view/PhysicsPaintTopBar.tsx` | Slider + gate removed | ✓ VERIFIED | 784 lines; no `reliefReplace` / `physics-aquarelle-relief-replace` in source |
| `app/src/components/physic-paint/physicsPaintStudio.css` | optional-relief-replace tier selectors removed (900 / 765) | ✓ VERIFIED | Diff removes the selector from both tiers beside emboss |
| `app/src/components/physic-paint/view/RightPanelLightTab.tsx` | Render-tab `Replace` row 0..100 Medium-only between Pressure size and Tip blur | ✓ VERIFIED | 205 lines; L51 gate, L141-158 row; canonical writers imported |
| `packages/efx-watercolor/probe/medium-engine/probe.ts` | `straightLine(y, p)`, pair rows at p 0, drive entry, pen ramp, speed sweep, `solidLandingParams` pin, capture fields | ✓ VERIFIED | 12523 lines; helpers + scene + capture inspected; probe re-run produced the new fields |
| `packages/efx-watercolor/probe/medium-engine/harness.test.ts` | Drive row + pair-row pins | ✓ VERIFIED | 4182 lines; new it passes (238 tests) |
| `.claude/skills/efx-paint-emboss-light/SKILL.md` | Shipped law + gates + anchors + pending UAT rows | ✓ VERIFIED | 206 lines; progressive Replace section rewritten |
| `.claude/skills/efx-paint-solid-bristle/SKILL.md` | Router row updated | ✓ VERIFIED | 29 lines; router line now names per-dab drive + RG Y lane |
| `.claude/skills/efx-paint-solid-bristle/references/surface-law.md` | Progressive Replace paragraph rewritten | ✓ VERIFIED | 79 lines |
| `.claude/skills/efx-paint-solid-bristle/references/seams-and-files.md` | Seams row updated | ✓ VERIFIED | 10 lines |
| `.claude/skills/efx-paint-solid-bristle/references/verification-gates.md` | Gates + 11 pending UAT rows | ✓ VERIFIED | 85 lines |
| `.planning/quick/261221-fte-read-specs-v2-2-1-gsd-quick-prompt-01-pr/261221-fte-SUMMARY.md` | Executor summary | ✓ VERIFIED | 376 lines; present (untracked — orchestrator commit) |

**Note:** `gsd_run query verify.artifacts` returned `total: 0` (the quick PLAN lists artifacts as bare path strings, not `{path}` objects) — artifact verification was performed manually (existence, substance, wiring above).

### Key Link Verification

| From | To | Via | Status | Details |
| --- | --- | --- | --- | --- |
| `packages/efx-watercolor/src/playground/Engine.ts` | `packages/efx-watercolor/src/playground/Engine.ts` | `processInput` drive → `stamp()` `const replace = P.reliefReplace * s.replaceDrive;` → erode gate `if (reliefAmount > 0) { if (replace > 0) … }` | WIRED | L3947 / L3960 → L4594 → L4715-4724; `relief.test.ts` gate-order pin passes |
| `packages/efx-watercolor/src/playground/Engine.ts` | `packages/efx-watercolor/src/playground/shaders.ts` | `bristleInk(…, replace)` → `bristleLayerInk(…, replace)` → `uniform1f(uReplaceW, replace)` → `bristleCoverLayerFS` Y lane → `mlbFieldY` / `slbReplaceW` / `layerReplaceW` → `strokeLayerReliefFS` + live `reliefAt` | WIRED | L4699 → L6066 → shaders L2832 / L2645 / L2551 / L2691 → L2965/2968 and L3469/3488; shader pins pass |
| `packages/efx-watercolor/src/playground/brushes.ts` | `packages/efx-watercolor/src/playground/params.ts` | bags `reliefReplace: 100` → canonical record bag (`AQUARELLE_GLOBAL_KEYS`) → `toEngineParams` `clamp01(num / 100)` → `P.reliefReplace` | WIRED | bags 100; `params.ts` L292 mapping; app bag tests (`aquarelleBrushDefaults`, `aquarelleToolFamily`, `aquarelleRecordState.sessionMemory`, `brushGroupMedium`) pass |
| `app/src/components/physic-paint/view/RightPanelLightTab.tsx` | `app/src/components/physic-paint/view/aquarelleRecordState.ts` | Render `Replace` SliderStepper → `setAquarelleParam('reliefReplace', value)` / `commitAquarelleSelectionParam('reliefReplace', next)` → canonical key → recorded bag → replay `toEngineParams` | WIRED | Imports `aquarelleParams` / `aquarelleActiveTool` / `aquarelleSelectedMediumId` / `setAquarelleParam` from `./aquarelleRecordState`; commit from `./aquarellePaintControls`; key in `AQUARELLE_GLOBAL_KEYS`; tests pass |
| `packages/efx-watercolor/probe/medium-engine/probe.ts` | `packages/efx-watercolor/probe/medium-engine/harness.test.ts` | `straightLine(y, p)`, `straightLine(y, 0)`, pen ramp + speed sweep helpers/scene/capture, `reliefReplace: 0` pin, harness registration pins | WIRED | Every pinned literal present in `probe.ts`; harness 238 passed; probe capture carries `penRamp` + `speedSweep` |

**Note:** `gsd_run query verify.key-links` reported `verified: false` with detail "Target not referenced in source" for all 5 links — the verb's heuristic looks for the literal `to` path text inside the `from` file, while these links are relative-import / self-file wirings with prose `via` descriptions. All five were verified manually against the source (above).

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| --- | --- | --- | --- | --- |
| `RightPanelLightTab.tsx` Replace row | `aquarelleParams.value.reliefReplace` | `aquarelleRecordState.ts` canonical signal / Medium preset bag | Yes (100 on the Medium bags, 0 default) | ✓ FLOWING |
| `Engine.ts` `stamp()` per-dab replace | `s.replaceDrive` | `processInput` per-sample real pen pressure or the dedicated `replaceSpeed` EMA over live sample geometry + timestamps | Yes (input queue) | ✓ FLOWING |
| `bristleCoverLayerFS` Y lane | `uReplaceW` | `replace` forwarded from `stamp()` → `bristleInk` → `bristleLayerInk` | Yes | ✓ FLOWING |
| `strokeLayerReliefFS` / live `reliefAt` | `layerReplaceW(uv)` | `layerFilm` / `motionFilm` attachment 0 `.y` → `slbReplaceW` | Yes | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| --- | --- | --- | --- |
| Pen-pressure ramp (inverted drive) | `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate relief-replace-pair --scenario relief-replace-pair` (re-run by verifier) | start {mean 0.0001515, peak 0.0007687} → end {mean 0.0006842, peak 0.005027}: end > start both | ✓ PASS |
| Pointer speed sweep | same capture | 0.5 / 1 digests byte-identical to zero-ceiling twin (`684388bf`, `5afb2433`); 3 end mean 0.0006638 < zero 0.0024762; 5 end 0.00056 < zero 0.0023768; 5 < 3 | ✓ PASS |
| Pair / lone ceiling rows | same capture | pair0/lone0 1.997, pair50/lone50 1.002, pair100/lone100 1.000; peaks ordered 0 > 50 > 100; absent-key digest equals row 0 | ✓ PASS |
| Layer per-texel pair | same capture | layerPair0.peak 0.012123 > layerPair100.peak 0.000493 > 0; layerSwitchDigest `a714eaa4` == layerPair100Digest; switch + replay digests equal all rows | ✓ PASS |
| Neutral identity | `node … run.mjs --gate neutral-identity` + `node … compare.mjs neutral-identity` (re-run by verifier) | `RESULT: PASS — all 12 fields equal` | ✓ PASS |
| Package unit pins | `pnpm --dir packages/efx-watercolor exec vitest run <9 relief/shader/brushes/decalNormal files>` | 9 files, 277 tests passed | ✓ PASS |
| Probe harness pins | `pnpm --dir packages/efx-watercolor exec vitest run probe/medium-engine/harness.test.ts` | 238 passed | ✓ PASS |
| Full package suite | `pnpm --dir packages/efx-watercolor exec vitest run` | 66 files passed, 1620 passed \| 8 skipped | ✓ PASS |
| Package typecheck | `pnpm --dir packages/efx-watercolor run check` | exit 0 | ✓ PASS |
| App typecheck | `pnpm --dir app exec tsc --noEmit` | exit 0 | ✓ PASS |
| App touched test files | `pnpm --dir app exec vitest run` (11 files: aquarelleParamVisibility, PhysicsPaintTopBar, AquarelleGlobalsPanel, physicsPaintRightPanelPaperSingleHome, physicsPaintRightPanelModuleGate, aquarelleBrushResponses, brushGroupMedium, aquarelleBrushDefaults, aquarelleToolFamily, aquarelleRecordState.sessionMemory, mediumSelection) | 11 files, 295 tests passed | ✓ PASS |
| Full app suite | `pnpm --dir app exec vitest run` | 520 files passed; 3 failed files: `projectIoFailureDialog.test.ts` (1, pre-existing wiring pin in untouched `autoSave.ts`), `PhysicsPaintReferenceGhost.test.ts` (8, pre-existing jsdom `getImageData`), `physicPaintBridge.test.ts` (1 flaky 20 s timeout — passes in isolation: 27 passed) | ✓ PASS (in-scope) — pre-existing / flaky, see Anti-Patterns |

### Probe Execution

| Probe | Command | Result | Status |
| --- | --- | --- | --- |
| `relief-replace-pair` | `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate relief-replace-pair --scenario relief-replace-pair` | exit 0 — MEDIUM-ENGINE CAPTURED, 2048x2048, 13.3 s; capture `/tmp/medium-engine/relief-replace-pair.json` (fresh mtime 2026-12-21T12:04:18Z); all assertions re-checked PASS | PASS |
| `neutral-identity` | `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate neutral-identity` then `node packages/efx-watercolor/probe/medium-engine/compare.mjs neutral-identity` | exit 0 — RESULT: PASS — all 12 fields equal (neutral-identity vs baseline) | PASS |

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| --- | --- | --- | --- | --- |
| fte-01 | 261221-fte-01 | Per-dab lightness drive (pen inverted + mouse speed EMA + `speedDrive`, `const replace = P.reliefReplace * s.replaceDrive`, HeldDab snapshot) | ✓ SATISFIED | Truth 1; `relief.test.ts` drive pins; probe penRamp + speedSweep |
| fte-02 | 261221-fte-01 | `P.reliefReplace` per-brush max + BRUSH_PRESETS 100 on the Medium surface responses + probe `straightLine(y, p)` / pair rows at p 0 / `solidLandingParams` pin | ✓ SATISFIED | Truth 2; `brushes.test.ts` + app bag pins; probe pair/absent-key rows |
| fte-03 | 261221-fte-02 | Layer per-texel weight (RG attachment 0 Y lane, `slbReplaceW` / `layerReplaceW` / `mlbFieldY`, `uReplaceW`, `strokeLayerReliefFS` + `reliefAt`, scalar binds removed, budget unchanged) | ✓ SATISFIED | Truth 3; shader pins; probe layer pair + switch digest; budget pin 11/15/12/16 |
| fte-04 | 261221-fte-03 | Render-tab `Replace` row + top-bar removal + probe pressure-ramp and speed-sweep rows + skill docs + full gates + SUMMARY pending UAT rows | ✓ SATISFIED | Truth 4 + Truth 5; app tests; probe; docs |

**Orphaned requirements:** none — `.planning/REQUIREMENTS.md` maps no requirement ID to quick `261221-fte` (quick-local IDs only, all four claimed by the plan).

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| --- | --- | --- | --- | --- |
| — | — | No `TBD` / `FIXME` / `XXX` / `TODO` / `HACK` / `PLACEHOLDER` markers in any of the 32 changed files (scan clean); no empty stubs / hollow props found in the changed paths | — | — |
| `app/src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts`, `app/src/lib/projectIoFailureDialog.test.ts` | — | Pre-existing failures (8 + 1) in files NOT modified by this phase; neither imports a changed file | ℹ️ Info | Logged in `deferred-items.md`; not a phase gap |
| `app/src/lib/physicPaintBridge.test.ts` | — | Flaky 20 s timeout under full-suite load (`63-05 brush-tip realm channels`); passes in isolation (27 passed) | ℹ️ Info | Not a regression; pre-existing flakiness noted by executor |

### Human Verification Required

The 11 live Studio UAT rows from the spec's acceptance table are pending (artist sign-off). None are code gaps; automation cannot judge the visible look / pointer feel.

#### 1. Pen, light pressure over a bump
**Test:** Medium response, light pen pressure, stroke over a bump.
**Expected:** The bump is planed; the stroke leaves its thin own slab (λ → max where pressure is light).
**Why human:** Artist visual judgment of the live Studio look.

#### 2. Pen, hard pressure
**Test:** Medium response, hard pen pressure.
**Expected:** Thickness adds — the additive path (stacking as before).
**Why human:** Visual look judgment on live canvas.

#### 3. One stroke, pressure ramp light → hard → light
**Test:** One continuous stroke with a light → hard → light pressure ramp.
**Expected:** The replace level progresses along the stroke (replace → stack → replace); no steps, no seam.
**Why human:** Continuous-stroke visible progression and seamlessness.

#### 4. Mouse fast stroke over a bump
**Test:** Mouse/trackpad fast stroke over a bump.
**Expected:** The bump is planed (λ → max).
**Why human:** Live pointer feel / visible look.

#### 5. Mouse slow stroke
**Test:** Mouse/trackpad slow stroke.
**Expected:** Additive — today's look.
**Why human:** Comparison against the shipped look.

#### 6. Mouse slow → fast ramp
**Test:** Mouse/trackpad slow → fast stroke.
**Expected:** The drive progresses along the stroke.
**Why human:** Live pointer feel / visible progression.

#### 7. Opacity < 100, Edge blur > 0 (open layer)
**Test:** Open layer stroke with Opacity < 100 and Edge blur > 0; live, committed and re-render.
**Expected:** live = committed: the per-texel weight survives merge pass 3 and the live `reliefAt`.
**Why human:** Live vs committed visual parity on the open-layer path (probe screen digests are evidence only).

#### 8. Cmd+drag
**Test:** Cmd+drag relief softening.
**Expected:** Relief softening unchanged (signed relief dig untouched).
**Why human:** Live gesture regression check.

#### 9. Old recorded stroke / undo-redo / re-render
**Test:** Old recorded stroke (absent key), undo/redo, re-render (Apply / Play / export).
**Expected:** absent key = 0 → byte-identical; replay parity.
**Why human:** Re-render parity on a user-side recorded script.

#### 10. UI
**Test:** Open Studio.
**Expected:** No Replace row in the top bar; the Render tab shows `Replace` (0..100, default 100, Medium context only); Watercolor context unchanged.
**Why human:** Live layout / interaction verification.

#### 11. Emboss 0
**Test:** Medium response with Emboss 0.
**Expected:** Replace inert (the erode stays inside `if (reliefAmount > 0)`).
**Why human:** Live visual regression check.

### Gaps Summary

No gaps. All five must-have truths, all 15 artifacts and all 5 key links were verified against the actual code at HEAD `73f279d99` (not just the SUMMARY): the per-dab lightness drive, the eight Medium preset ceilings, the RG Y-lane per-texel replace weight, the Render-tab `Replace` row / top-bar removal, the probe drive rows and the skill docs are all present, wired and exercised. Re-run gates: package suite 66 files / 1620 passed, typechecks exit 0, probe `relief-replace-pair` + `neutral-identity` PASS. The only non-green app-suite items are two pre-existing unrelated failing test files (untouched by the diff, logged to `deferred-items.md`) and one flaky timeout that passes in isolation.

The phase exits as `human_needed` because the 11 live Studio UAT rows are artist-judgment items that remain pending.

---

_Verified: 2026-12-21T12:06:59Z_
_Verifier: Claude (gsd-verifier)_
