---
phase: 261228-moi-read-specs-v2-2-1-gsd-quick-prompt-17-ph
verified: 2026-12-28T16:07:30Z
status: human_needed
score: 6/6 must-haves verified
covered_files:
  - ".claude/skills/efx-paint-auto-color/SKILL.md"
  - ".claude/skills/efx-paint-edge-layer/SKILL.md"
  - ".claude/skills/efx-paint-photo-placement/SKILL.md"
  - ".claude/skills/efx-studio-paint/SKILL.md"
  - ".planning/quick/261228-moi-read-specs-v2-2-1-gsd-quick-prompt-17-ph/261228-moi-PLAN.md"
  - ".planning/quick/261228-moi-read-specs-v2-2-1-gsd-quick-prompt-17-ph/261228-moi-SUMMARY.md"
  - "app/src/components/physic-paint/engine/aquarelleLayerContract.test.ts"
  - "app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.test.ts"
  - "app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.tsx"
  - "app/src/components/physic-paint/view/aquarelleRecordState.test.ts"
  - "packages/efx-watercolor/src/bake/aquarelleBake.photoBase.test.ts"
  - "packages/efx-watercolor/src/playground/Engine.ts"
  - "packages/efx-watercolor/src/playground/blender.test.ts"
  - "packages/efx-watercolor/src/playground/coverage.test.ts"
  - "packages/efx-watercolor/src/playground/coverageLifecycle.test.ts"
  - "packages/efx-watercolor/src/playground/edgeBlur.test.ts"
  - "packages/efx-watercolor/src/playground/motionLayer.test.ts"
  - "packages/efx-watercolor/src/playground/photoPrint.test.ts"
  - "packages/efx-watercolor/src/playground/relief.test.ts"
  - "packages/efx-watercolor/src/playground/shaders.ts"
  - "packages/efx-watercolor/src/playground/solidMarker.test.ts"
  - "packages/efx-watercolor/src/playground/toothGate.ts"
covered_digest: "v5:sha256:c1949500a7cc4bde3b9ddb4c55612091f2cf7b8ac439402d332188bb8b7934ea"
behavior_unverified: 0
overrides_applied: 0
human_verification:
  - test: "SPEC row 1 — Auto-color dropdown"
    expected: "ONE two-position mode switch: the label inside reads the active mode (`Auto-color` / `Photo reveal`); clicking flips; Photo reveal position → reveal on, the option rows disabled; flipping back → Auto-color; the menu stays open on a flip; the trigger and bare R keep their laws"
    why_human: "Live UAT row (artist sign-off in the running app; project rule: no done before live UAT). SUMMARY row PENDING."
  - test: "SPEC row 2 — Photo reveal, Medium response, strong pen pressure (Opacity 100)"
    expected: "a firm / strong pen press prints the photo at full 100 % — the artist no longer needs the pen's absolute maximum"
    why_human: "Live pen-pressure calibration is an artist judgement (PRINT_PRESS_FULL = 0.8 is the plan-settled value; UAT rows 2–4 are the acceptance). SUMMARY row PENDING."
  - test: "SPEC row 3 — Photo reveal, light pen pressure vs repeated light passes"
    expected: "light = faint / translucent photo; repeated light passes build the photo's opacity locally toward opaque"
    why_human: "Live UAT row (artist sign-off in the running app). SUMMARY row PENDING."
  - test: "SPEC row 4 — Photo reveal with the Opacity parameter (e.g. 60)"
    expected: "a strong-pressure reveal pass tops out at the Opacity value (60 % photo over the paint); Opacity 100 → 100 %; light press stays fainter; repeated passes build up"
    why_human: "Live UAT row (artist sign-off in the running app; the stroke-layer ceiling is proven by source pins + shipped layer law, not by a GPU probe). SUMMARY row PENDING."
  - test: "SPEC row 5 — Photo reveal with Opacity 100 (default)"
    expected: "unchanged from the shipped jgk law — reference-first source, tip shape, relief, H peek, no reference → nothing"
    why_human: "Live UAT row (artist sign-off in the running app). SUMMARY row PENDING."
  - test: "SPEC row 6 — Watercolor response (Watercolor group) in reveal mode (R on)"
    expected: "painting reveals the photo through the watercolor stroke: the watercolor's own transparency is the image's alpha — a soft wash-like photo reveal, nothing outside the stroke"
    why_human: "Live UAT row (artist sign-off in the running app; the watercolor photo path is proven by source pins + shader derivation tests, not by a GPU probe). SUMMARY row PENDING."
  - test: "SPEC row 7 — Watercolor reveal, light vs strong pen pressure"
    expected: "follows the watercolor's own alpha law (pressure / water / load shape the transparency)"
    why_human: "Live UAT row (artist sign-off in the running app). SUMMARY row PENDING."
  - test: "SPEC row 8 — Undo / redo, leave-reopen, Apply, Play Script bake"
    expected: "the reveal strokes (Medium with Opacity, Watercolor) replay identically — live = committed"
    why_human: "Live UAT row (artist sign-off in the running app; the tool-based record gate is proven by node tests, the GPU replay pixel identity by the artist). SUMMARY row PENDING."
  - test: "SPEC row 9 — Mode OFF afterwards, another stroke / tool"
    expected: "unchanged — every existing record and baseline byte-identical (no reference, no photoPrint → shipped bytes)"
    why_human: "Live UAT row (artist sign-off in the running app; probe baselines already proved byte-identical here). SUMMARY row PENDING."
  - test: "SPEC row 10 — No reference and no placement"
    expected: "nothing is deposited (no crash, no Blend) for every response"
    why_human: "Live UAT row (artist sign-off in the running app). SUMMARY row PENDING."
  - test: "SPEC row 11 — Pen 1B in reveal mode"
    expected: "unchanged — nothing deposited (not surface-bristle, not watercolor)"
    why_human: "Live UAT row (artist sign-off in the running app). SUMMARY row PENDING."
---

# Quick 261228-moi Verification Report

**Phase Goal:** Read SPECS/v2.2.1/GSD-QUICK-PROMPT-17-photo-reveal-round2.md and implement it exactly — (1) Auto-color dropdown shows ONE two-position mode switch (Auto-color ⇄ Photo reveal, Photo Reference dialog idiom: label reads the active mode, aria-checked true = Photo reveal, reveal never persists, stored Auto-color preserved, menu stays open, option rows disabled while reveal; the two switch rows leave); (2) `printPress` gains a full-reach divisor (`PRINT_PRESS_FULL`, TS + GLSL twins): a firm pen press reaches full alpha 1, light stays faint, passes accumulate, zero → 0; (3) Opacity governs the reveal — `layerStrokeActive` admits `'photoPrint'`, the print dab lands on the stroke layer and commits `aEff = A·cover_L` (strong press reaches the Opacity value), Opacity 100 stays the shipped direct path byte-identical; (4) Watercolor reveal — the `photoPrint` dab admits `brushGroupOf === 'watercolor'` (Pen 1B excluded), photo colour replaces the pigment in the Body-0 stamp and Body > 0 coverage deposit with the watercolor dab's own alpha (no printPress factor), presence-gated, live = committed in every bake path. No reference → byte-identical; shortcuts help unchanged; skill docs updated.
**Verified:** 2026-12-28T16:07:30Z
**Status:** human_needed
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
| --- | ----- | ------ | -------- |
| 1 | The Auto-color dropdown shows ONE two-position mode switch (Auto-color ⇄ Photo reveal) using the Photo Reference dialog's idiom: `role="switch"`, `aria-checked` true = Photo reveal, the `-mode-switch-label` span reads the ACTIVE mode (`Photo reveal` / `Auto-color`), `-mode-switch-knob`; the two switch rows leave, no checkbox input, no second `role="switch"`; flip Auto-color → reveal calls `setAquarellePhotoRevealEnabled(true)` only (never persists, stored Auto-color untouched, menu stays open); flip reveal → Auto-color calls `setAquarelleAutoColorEnabled(true)` + `persistAquarelleAutoColor()` (menu stays open); switch disabled only by `disabled`; grid px / source / Re-sample keep `disabled \|\| reveal`; trigger and bare R keep their laws. | ✓ VERIFIED | `app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.tsx` 145–162: one `<button type="button" role="switch" aria-checked={reveal ? 'true' : 'false'} disabled={disabled} class={`physics-paint-photo-reference-mode-switch${reveal ? ' is-on' : ''}`}>` with `<span class="...-mode-switch-label">{reveal ? 'Photo reveal' : 'Auto-color'}</span>` and `<span class="...-mode-switch-knob" aria-hidden="true" />`; onClick: `if (reveal) { setAquarelleAutoColorEnabled(true); persistAquarelleAutoColor(); return; } setAquarellePhotoRevealEnabled(true);` (152–158). `grep -c 'role="switch"'` = 1, `type="checkbox"` = 0, no `physics-paint-photo-reference-switch*` class and no `toggleAquarellePhotoReveal` import. Grid px `disabled={disabled || reveal}` (170), source `disabled={disabled || reveal || unavailable}` (193), SliderStepper `disabled={disabled || reveal}` (213); trigger handler (110–120) intact. `setAquarelleAutoColorEnabled` clears reveal before its early return (`aquarelleAutoColor.ts` 54–61). Component tests 25/25 pass (markup, both flip directions, no-save / menu-open, reveal-ON disabled law, COMPONENT_SOURCE pins). |
| 2 | `printPress` gains a full-reach mapping: `PRINT_PRESS_FULL = 0.8` exported from toothGate, `printPress(p) = clamp01(p / PRINT_PRESS_FULL) ** PRINT_PRESS_POW`; mouse/touch simPressure (0.9..1) ≥ FULL prints at exactly 1, a firm pen press (≥ 0.8) reaches 1, light press stays faint (0.4 → 0.25, 0.2 → 0.0625), zero and non-finite → 0, continuous and monotone; the TS twin and the GLSL twin in `BRISTLE_PRINT_UNIFORMS` share `PRINT_PRESS_FULL` through `glslFloat`; `PRINT_ALPHA` and the shipped surface gathers / 12 print consumers stay byte-identical otherwise. | ✓ VERIFIED | `packages/efx-watercolor/src/playground/toothGate.ts`: `PRINT_PRESS_POW = 2` (315), `export const PRINT_PRESS_FULL = 0.8` (324), `printPress(p)` = `if (!Number.isFinite(p)) return 0; return Math.pow(clamp01(p / PRINT_PRESS_FULL), PRINT_PRESS_POW)` (327–330). `shaders.ts` line 16 imports `PRINT_PRESS_FULL`; `BRISTLE_PRINT_UNIFORMS` (2278–2286) declares `const float PRINT_PRESS_FULL = ${glslFloat(PRINT_PRESS_FULL)};` and `return pow(clamp(p / PRINT_PRESS_FULL, 0.0, 1.0), PRINT_PRESS_POW);`; `PRINT_ALPHA` (4602–4603) byte-identical. `git diff fef8f0308..db59cddc5 -- shaders.ts` deletions are only the import line, two comment lines, the old `printPress` body and a comment — no shipped gather / consumer string changed. `photoPrint.test.ts` (35 tests pass) pins the curve (FULL → 1, FULL/2 → 0.25, 0.2 → 0.0625, 1 → 1, clamp, NaN/Inf → 0, monotone sweep) and the exact GLSL twin text. |
| 3 | Opacity governs the reveal: `layerStrokeActive` admits `s.tool === 'photoPrint'` beside `'brush' \| 'blender'` under the shipped gate; with the layer open a photoPrint dab lands on the layer (`bristleLayerInk` via the print gather / print cover-layer variants) and the stroke-end commit merges `aEff = A·cover_L` (A = 1 − edgeFade) so a strong-pressure pass tops out at the Opacity value; the layer fallback marker arm uses honest print marker variants (`bristleMarkerPrint*`) derived from `bristleMarkerFS` with the print gather; Opacity 100 + edgeBlur 0 + motion off opens no layer → shipped direct path byte-identical. | ✓ VERIFIED | `Engine.ts` 1735–1748: `return !s.smoothRelief && (this.params.edgeFade > 0 \|\| this.params.edgeBlur > 0 \|\| this.motionLayerActive()) && (s.tool === 'brush' \|\| s.tool === 'blender' \|\| s.tool === 'photoPrint') && isBristleResponse(this.brush);` (Opacity 100 → edgeFade 0 → gate false when edgeBlur 0 and motion off). `printGatherProgram` signature `'bristleDeposit' \| 'bristleCover' \| 'bristleCoverLayer' \| 'bristleMarker'` (6439) with the four lazy record literals carrying the marker entries (`bristleMarkerPrintFS` / `CornerFS` / `OffsetFS` / `OffsetCornerFS`, 6442–6472); `gatherPrint*` record field types include `'bristleMarker'` (929–934); `gatherProgram` print branch routes `which === 'bristleMarker'` to `printGatherProgram` (6491). `shaders.ts` `photoPrintMarker(base, gather) = base.replace(BRISTLE_GATHER, () => gather)` (4649–4651) and the four `bristleMarkerPrint*` exports (4653–4659); `bristleMarkerFS` untouched. Moved layer-gate pins carry the three-tool clause in edgeBlur (460/466), relief (1038), motionLayer (214), coverageLifecycle (585), blender (265), photoPrint.test.ts; solidMarker pins the print markers + count 6 → 11. `mergeStrokeLayer` / `bristleLayerInk` unchanged (shipped `aEff = A·cover_L` law). Tests green. |
| 4 | Watercolor reveal: the photoPrint dab guard admits `brushGroupOf(this.brush) === 'watercolor'` (11 presets) beside the 8 Medium surface responses (Pen 1B still excluded); the photo colour replaces the pigment in the Body-0 additive stamp (`stampPhotoFS`) and the Body > 0 coverage deposit (`coverDepositPhotoFS`), sampled at `vUv` with presence gate `step(1.0 / 255.0, texture(uPrintB, vUv).a)`; the dab's own alpha stays the image's alpha (stamp footprint `f` / `a = uAmount·(1 − e^(−uDensity·m))`); NO printPress factor on the watercolor path; scatter lane 0; `coverPass` / `bodyCoverFS` / `coverMaskFS` unchanged; the wet gate keeps excluding `dabPhotoPrint`. | ✓ VERIFIED | `shaders.ts`: `stampPhotoFS` (109–119) = `stampFS` with only the sampler declarations (`uPrintA`/`uPrintB`) and the two pigment outputs substituted → `o0 = texture(uPrintA, vUv) * (f * photoPresence); o1 = vec4(texture(uPrintB, vUv).rgb * (f * photoPresence), 0.0);`; `coverDepositPhotoFS` (762–772) keeps `a = uAmount * (1.0 - exp(-uDensity * m))` and replaces the outputs with the photo pair × `(a * photoPresence)`, 4th lane 0.0; no `printPress` in either (tests pin it). `Engine.ts` guard (5307): `if (this.dabPhotoPrint && ((!isSurfaceBristleResponse(this.brush) && brushGroupOf(this.brush) !== 'watercolor') \|\| !this.photoPrintBound())) break;`. Programs registered outside the pinned literal: `this.programs.stampPhoto = this.g.program(S.stampPhotoFS);` / `coverDepositPhoto = ...` (1334–1335). `drawStamp` selects `stampPhoto` under `dabPhotoPrint && photoBaseTarget !== null` and binds `uPrintA`/`uPrintB` via `g.bindTex(14/15, ...)` (5761, 5766–5769); `coverageDeposit` selects `coverDepositPhoto` and binds the same (5993, 5996–5999). Wet gate `if (!this.dabPhotoPrint)` (5629) unchanged. `brushes.ts`: 11 `group: 'watercolor'` presets (509–597). Probe watercolor-50 passes (all 12 fields equal). Tests green (photoPrint 35, coverage 10, solidMarker 58). |
| 5 | Live = committed and identity: the record gate reads the recorded TOOL `'photoPrint'` (`getAquarellePhotoPrintStrokesForFrame` filters `.tool === 'photoPrint'`; aquarelleBake `isPhotoPrintStroke` checks the engine tool), never a response/brush id — a watercolor photoPrint stroke binds the photo base live (`syncPhotoBase`) and in the bake (`photoBaseReference`); a non-photoPrint watercolor stroke never binds; without a reference and without a photoPrint stroke every shipped path stays byte-identical (probe baselines unchanged). | ✓ VERIFIED | `app/src/components/physic-paint/view/aquarelleRecordState.ts` 3894: `(event.engine as AquarelleStrokePayload).tool === 'photoPrint'`; `packages/efx-watercolor/src/bake/aquarelleBake.ts` 1005–1014 `isPhotoPrintStroke` reads `(stroke.engine as { tool?: string } \| undefined)?.tool === 'photoPrint'` → `photoBaseForStroke`; both source files have an empty diff across the 3 commits (verify-only, as planned). New tests: `aquarelleRecordState.test.ts` (21 tests, incl. watercolor reveal-ON stroke returned by the selector, tool `'brush'` not returned, selector source pin), `aquarelleLayerContract.test.ts` (39 tests, `syncPhotoBase` slice negative pins: no brushId / isSurfaceBristleResponse), `aquarelleBake.photoBase.test.ts` (25 tests, incl. watercolor photoPrint binds `[reference]` by tool and tool `'brush'` never calls the resolver). Four probe compares at "all 12 fields equal"; baselines dir `git status` empty. |
| 6 | The skill docs (efx-paint-photo-placement, efx-paint-auto-color, efx-studio-paint, efx-paint-edge-layer; efx-paint-parity-cache only if a statement changed) describe the one mode switch, the full-reach pressure curve, the Opacity ceiling through the stroke layer and the Watercolor reveal; the full gate chain is green; the SUMMARY carries the 11 SPEC UAT rows verbatim, all PENDING. | ✓ VERIFIED | Keyword greps pass: `PRINT_PRESS_FULL` + `mode switch` in efx-paint-photo-placement, `mode switch` in efx-paint-auto-color, `PRINT_PRESS_FULL` + `stampPhotoFS` in efx-studio-paint, `photoPrint` in efx-paint-edge-layer. `git diff fef8f0308..db59cddc5 -- .claude/skills/efx-paint-parity-cache/SKILL.md` empty (rechecked, untouched). Gate chain re-run by the verifier: package build exit 0, package check exit 0, package full vitest 78 files / 1981 passed | 8 skipped, app tsc exit 0, app targeted 3 files 85/85, 4 probe compares PASS, baselines byte-identical. SUMMARY UAT table compared programmatically against SPEC lines 108–118: all 11 rows verbatim, Status PENDING ×11. |

**Score:** 6/6 truths verified (0 present, behavior-unverified)

### Required Artifacts

| Artifact | Expected | Status | Details |
| -------- | -------- | ------ | ------- |
| `packages/efx-watercolor/src/playground/toothGate.ts` | `PRINT_PRESS_FULL` + full-reach `printPress` | ✓ VERIFIED | `PRINT_PRESS_FULL = 0.8` exported (324), `printPress` with non-finite guard + `Math.pow(clamp01(p / PRINT_PRESS_FULL), PRINT_PRESS_POW)` (327–330); imported by shaders.ts and photoPrint.test.ts |
| `packages/efx-watercolor/src/playground/shaders.ts` | `BRISTLE_PRINT_UNIFORMS` PRINT_PRESS_FULL twin, `bristleMarkerPrint*` variants, `stampPhotoFS`, `coverDepositPhotoFS` | ✓ VERIFIED | 2282–2285 PRINT_PRESS_FULL const via glslFloat + divided printPress; 4649–4659 `photoPrintMarker` + four marker exports; 109–119 `stampPhotoFS`; 762–772 `coverDepositPhotoFS`; shipped bases untouched (diff deletions only import/comment/printPress body) |
| `packages/efx-watercolor/src/playground/Engine.ts` | layerStrokeActive admits photoPrint; printGatherProgram/gatherProgram include bristleMarker; watercolor guard; drawStamp/coverageDeposit photo selection | ✓ VERIFIED | 1746–1747 three-tool clause; 6439/6442–6472 print markers + four records; 6491 gatherProgram print branch; 5307 watercolor guard; 1334–1335 programs registered outside the pinned literal; 5761/5766–5769 drawStamp selection + binds 14/15; 5993/5996–5999 coverageDeposit selection + binds 14/15; 5629 wet gate unchanged |
| `app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.tsx` | one mode switch row | ✓ VERIFIED | One `role="switch"` button (145–162), active-mode label, knob, flip law, `disabled={disabled}`; option rows keep `disabled \|\| reveal`; no checkbox, no second switch row |
| `packages/efx-watercolor/src/playground/photoPrint.test.ts` | full-reach curve, layer gate, print marker variants, watercolor print variants | ✓ VERIFIED | 35 tests (incl. curve, exact GLSL pin, `bristleMarkerPrint*` derivations, `stampPhotoFS` / `coverDepositPhotoFS` derivations, predicate tests for 11 watercolor ids + Pen 1B excluded); all pass |
| `.claude/skills/efx-paint-photo-placement/SKILL.md`, `.claude/skills/efx-paint-auto-color/SKILL.md`, `.claude/skills/efx-studio-paint/SKILL.md`, `.claude/skills/efx-paint-edge-layer/SKILL.md` | docs updated | ✓ VERIFIED | Keyword greps pass; diffs read; efx-paint-parity-cache left untouched |
| `.planning/quick/261228-moi-read-specs-v2-2-1-gsd-quick-prompt-17-ph/261228-moi-SUMMARY.md` | SUMMARY with 11 UAT rows PENDING | ✓ VERIFIED | Exists (untracked — orchestrator docs commit pending); 11 rows verbatim from SPEC, all PENDING |

### Key Link Verification

| From | To | Via | Status | Details |
| ---- | -- | --- | ------ | ------- |
| toothGate.printPress / PRINT_PRESS_FULL | shaders BRISTLE_PRINT_UNIFORMS → PRINT_ALPHA → Engine dabPhotoPrintPress / bindGather uEdgePress | import + GLSL const + uniform bind | ✓ WIRED | `shaders.ts` line 16 imports `PRINT_PRESS_FULL`; 2282 `const float PRINT_PRESS_FULL = ${glslFloat(PRINT_PRESS_FULL)};`; 2284 `pow(clamp(p / PRINT_PRESS_FULL, ...))`; `PRINT_ALPHA` 4603 multiplies `printPress(uEdgePress)`; `Engine` `dabPhotoPrintPress` (5290) unchanged from jgk; bindGather binds uEdgePress in the print branch |
| Engine.layerStrokeActive (admits photoPrint) | bristleLayerInk → gatherProgram print branch → printGatherProgram (incl. `'bristleMarker'` → bristleMarkerPrint*) → mergeStrokeLayer aEff = A·cover_L | call chain + gather selection | ✓ WIRED | 1746–1747 tool clause under the shipped gate; 6491 print branch routes `bristleDeposit`/`bristleCover`/`bristleCoverLayer`/`bristleMarker` to `printGatherProgram`; 6442–6472 four record literals carry the `bristleMarkerPrint*` programs; `mergeStrokeLayer` unchanged (shipped `aEff = A·cover_L` ceiling) |
| Engine.stamp guard (`brushGroupOf(this.brush) === 'watercolor'`) | drawStamp / coverageDeposit → programs stampPhoto / coverDepositPhoto → stampPhotoFS / coverDepositPhotoFS (uPrintA/uPrintB units 14/15) | program selection + texture binds | ✓ WIRED | Guard 5307; programs 1334–1335; drawStamp 5761 + binds 5767–5768; coverageDeposit 5993 + binds 5997–5998; `photoBaseTarget.tex[0]/tex[1]` bound to units 14/15 (matching bindGather print binds 6882–6883) |
| aquarelleRecordState.getAquarellePhotoPrintStrokesForFrame (`.tool === 'photoPrint'`) | AquarelleCanvasLayer.syncPhotoBase + aquarelleBake photoBaseReference / photoBaseForStroke (tool check) | selector + tool check | ✓ WIRED | `aquarelleRecordState.ts` 3894 filters `.tool === 'photoPrint'`; `aquarelleBake.ts` 1005–1014 tool check; both source files untouched across the 3 commits (verify-only); node tests exercise the selector + bake seam |
| aquarelleAutoColor setAquarellePhotoRevealEnabled / setAquarelleAutoColorEnabled + persistAquarelleAutoColor | PhysicsPaintAutoColorButton mode switch | import + onClick | ✓ WIRED | Component imports 55–61; onClick 151–158 calls the setters + persist in the reveal→Auto-color branch only; setters in `aquarelleAutoColor.ts` 54–61 (clears reveal before compare-then-write) / 75–78; component tests pin both flips, no-save, menu-open |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| -------- | ------------- | ------ | ------------------ | ------ |
| `PhysicsPaintAutoColorButton` | `reveal` / `enabled` | `aquarellePhotoRevealEnabled` / `aquarelleAutoColorEnabled` signals | Yes | ✓ FLOWING |
| `Engine.drawStamp` / `coverageDeposit` | `this.photoBaseTarget.tex[0]` / `[1]` | bound photo-base raster (`photoBaseTarget`, null-guarded; guard 5307 requires `photoPrintBound()`) | Yes when a photo base is bound; null → shipped path | ✓ FLOWING |
| print alpha path | `dabPhotoPrintPress` → `uEdgePress` | per-sample authored pressure `pr` from the recorded `AquarellePoint.p` | Yes | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| package build | `pnpm --dir packages/efx-watercolor run build` | exit 0 (tsup ESM + DTS) | ✓ PASS |
| package type check | `pnpm --dir packages/efx-watercolor run check` | exit 0 | ✓ PASS |
| package targeted vitest (11 files: photoPrint, edgeBlur, relief, motionLayer, coverageLifecycle, blender, solidMarker, coverage, scattering, underlayPickup, aquarelleBake.photoBase) | `pnpm --dir packages/efx-watercolor exec vitest run <11 files>` | 11 files, 380/380 passed | ✓ PASS |
| package full vitest | `pnpm --dir packages/efx-watercolor exec vitest run` | 78 files, 1981 passed \| 8 skipped (1989) | ✓ PASS |
| app targeted vitest (PhysicsPaintAutoColorButton, aquarelleRecordState, aquarelleLayerContract) | `pnpm --dir app exec vitest run <3 files>` | 3 files, 85/85 passed | ✓ PASS |
| app type check | `pnpm --dir app exec tsc --noEmit` | exit 0 | ✓ PASS |
| app full vitest | `pnpm --dir app exec vitest run --reporter=json --outputFile=/tmp/moi-verif-app-vitest2.json` | 11577 total, 11470 passed, 10 failed — failing files: the two pre-existing allow-listed (`src/lib/projectIoFailureDialog.test.ts`, `src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts`) plus `src/lib/physicPaintBridge.test.ts` (one 20 s test timeout under full-suite load; passes standalone 222 passed \| 1 skipped, 3.15 s; unrelated to this quick — not in its diff) | ✓ PASS (with note) |
| baselines byte-identical | `git status --porcelain -- packages/efx-watercolor/probe/medium-engine/baselines` | empty | ✓ PASS |

### Probe Execution

| Probe | Command | Result | Status |
| ----- | ------- | ------ | ------ |
| photo-blend | `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate photo-blend --scenario photo-blend` + `compare.mjs photo-blend` | all 12 fields equal (2ef0cde0 / 72bd70df / 97c0dc09 / 44e9fa5b, 512x512) | ✓ PASS |
| blender | `run.mjs --gate blender --scenario blender` + `compare.mjs blender` | all 12 fields equal (1a37a3b7 / 29531877 / 1ed9fa19 / 86c49bbb, 512x512) | ✓ PASS |
| neutral-identity | `run.mjs --gate neutral-identity` + `compare.mjs neutral-identity` | all 12 fields equal (d2bd637a / 291d4a11 / 6ba88334 / 13b8af1d, 256x256) | ✓ PASS |
| watercolor-50 | `run.mjs --gate watercolor-50 --scenario watercolor-50 --size 1080` + `compare.mjs watercolor-50` | all 12 fields equal (2b4a86d7 / 7f56e401 / bc74be59 / 432f3a3f, 1080x1080) | ✓ PASS |
| baselines byte-identical | `git status --porcelain -- packages/efx-watercolor/probe/medium-engine/baselines` | empty | ✓ PASS |

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ----------- | ----------- | ------ | -------- |
| moi-01 | 261228-moi-PLAN.md (Task 3) | One mode switch in the Auto-color dropdown | ✓ SATISFIED | `PhysicsPaintAutoColorButton.tsx` 145–162, 25 component tests, COMPONENT_SOURCE pins |
| moi-02 | Task 1 | Full-reach print pressure (`PRINT_PRESS_FULL = 0.8`, TS + GLSL twins) | ✓ SATISFIED | `toothGate.ts` 315–330, `shaders.ts` 2282–2285, curve tests, probes unchanged |
| moi-03 | Task 1 | Opacity ceiling through the stroke layer + honest print marker fallback | ✓ SATISFIED | `Engine.ts` 1746–1747, 6439–6472, 6491; `shaders.ts` 4649–4659; moved layer-gate pins; solidMarker count 6 → 11 |
| moi-04 | Task 2 | Watercolor reveal (`stampPhotoFS` / `coverDepositPhotoFS`, `brushGroupOf === 'watercolor'`, Pen 1B excluded) | ✓ SATISFIED | `shaders.ts` 109–119, 762–772; `Engine.ts` 5307, 1334–1335, 5761–5769, 5993–5999; photoPrint / coverage / solidMarker tests; watercolor-50 probe equal |
| moi-05 | Task 2 | Live = committed tool-based record gate | ✓ SATISFIED | `aquarelleRecordState.ts` 3894, `aquarelleBake.ts` 1005–1014 (verify-only, untouched); `aquarelleRecordState.test.ts` / `aquarelleLayerContract.test.ts` / `aquarelleBake.photoBase.test.ts` |
| moi-06 | Task 3 | Docs + full gate chain + SUMMARY with 11 UAT rows PENDING | ✓ SATISFIED | 4 SKILL.md keyword greps; parity-cache untouched; gate chain re-run green; SUMMARY rows verbatim PENDING |

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| — | — | None — `git diff fef8f0308..db59cddc5` adds no TBD/FIXME/XXX/TODO/HACK line in any changed file; no stub; no hollow prop (data flow traced) | — | — |

### Human Verification Required

All 11 SPEC acceptance rows (`SPECS/v2.2.1/GSD-QUICK-PROMPT-17-photo-reveal-round2.md` lines 108–118) are recorded verbatim in `261228-moi-SUMMARY.md` with Status PENDING. Automated verification is not live UAT; the project rule is no done before live UAT. Items:

1. **SPEC row 1 — Auto-color dropdown mode switch.** Test: open the Auto-color dropdown. Expected: ONE two-position mode switch — label inside reads the active mode (`Auto-color` / `Photo reveal`); clicking flips; Photo reveal position → reveal on, option rows disabled; flipping back → Auto-color; the menu stays open on a flip; trigger and bare R keep their laws.
2. **SPEC row 2 — Strong pen pressure (Opacity 100).** Test: photo reveal with a Medium response, firm/strong pen press. Expected: prints the photo at full 100 % — no need for the pen's absolute maximum.
3. **SPEC row 3 — Light pressure vs repeated light passes.** Expected: light = faint/translucent photo; repeated light passes build the photo's opacity locally toward opaque.
4. **SPEC row 4 — Opacity parameter (e.g. 60).** Expected: a strong-pressure reveal pass tops out at the Opacity value (60 % photo over the paint); Opacity 100 → 100 %; light press stays fainter; repeated passes build up.
5. **SPEC row 5 — Opacity 100 (default).** Expected: unchanged from the shipped jgk law — reference-first source, tip shape, relief, H peek, no reference → nothing.
6. **SPEC row 6 — Watercolor response in reveal mode (R on).** Expected: painting reveals the photo through the watercolor stroke — the watercolor's own transparency is the image's alpha, a soft wash-like photo reveal, nothing outside the stroke.
7. **SPEC row 7 — Watercolor reveal, light vs strong pressure.** Expected: follows the watercolor's own alpha law (pressure / water / load shape the transparency).
8. **SPEC row 8 — Undo / redo, leave-reopen, Apply, Play Script bake.** Expected: reveal strokes (Medium with Opacity, Watercolor) replay identically — live = committed.
9. **SPEC row 9 — Mode OFF afterwards, another stroke / tool.** Expected: unchanged — every existing record and baseline byte-identical (no reference, no photoPrint → shipped bytes).
10. **SPEC row 10 — No reference and no placement.** Expected: nothing deposited (no crash, no Blend) for every response.
11. **SPEC row 11 — Pen 1B in reveal mode.** Expected: unchanged — nothing deposited (not surface-bristle, not watercolor).

### Gaps Summary

No gaps found. All 6 must-have truths are VERIFIED against the codebase; all 7 artifacts are substantive and wired; all 5 key links are WIRED; no blocker anti-patterns; no debt markers added. Deterministic gates re-run by the verifier: package build exit 0, package check exit 0, package full vitest 78 files / 1981 passed | 8 skipped, app tsc exit 0, app targeted 3 files 85/85, all four probe compares at "all 12 fields equal" (digests match the executor's reported values), probe baselines byte-identical. The SUMMARY carries the 11 SPEC UAT rows verbatim, all PENDING.

Non-blocking observations:
- The four probes do not exercise the `photoPrint` tool (the probe scenarios are photo-blend / blender / neutral-identity / watercolor-50, no photo base bound); the print-pressure curve, the stroke-layer admission and the watercolor photo deposit are proven by source-pin / derivation tests and static GLSL review, not by a headless GPU probe. The 11 live-UAT rows remain the acceptance for the visual behaviour.
- App full vitest on the verifier machine hit one extra failure: `src/lib/physicPaintBridge.test.ts` "63-05 brush-tip realm channels import round trip…" timed out at 20 s under full-suite load (the executor's gate run had 9 failures in the two allow-listed files only). The file passes standalone (222 passed | 1 skipped, 3.15 s) and is not touched by this quick's diff — a load-sensitive flake, not a regression.
- The two pre-existing failing app files (`src/lib/projectIoFailureDialog.test.ts`, `src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts`) are outside this quick's scope.
- `261228-moi-SUMMARY.md` is untracked; the orchestrator commits it.

Overall status is `human_needed` because the 11 SPEC live UAT rows remain PENDING artist sign-off (project rule: no done before live UAT).

---

_Verified: 2026-12-28T16:07:30Z_
_Verifier: Claude (gsd-verifier)_
