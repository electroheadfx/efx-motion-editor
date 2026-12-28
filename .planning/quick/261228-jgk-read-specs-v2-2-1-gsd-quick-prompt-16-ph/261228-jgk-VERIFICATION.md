---
phase: 261228-jgk-read-specs-v2-2-1-gsd-quick-prompt-16-ph
verified: 2026-12-28T14:26:55Z
status: human_needed
score: 7/7 must-haves verified
covered_files:
  - ".claude/skills/efx-paint-auto-color/SKILL.md"
  - ".claude/skills/efx-paint-photo-placement/SKILL.md"
  - ".claude/skills/efx-studio-paint/SKILL.md"
  - ".planning/quick/261228-jgk-read-specs-v2-2-1-gsd-quick-prompt-16-ph/261228-jgk-PLAN.md"
  - ".planning/quick/261228-jgk-read-specs-v2-2-1-gsd-quick-prompt-16-ph/261228-jgk-SUMMARY.md"
  - "app/src/components/physic-paint/PhysicsPaintStudio.test.ts"
  - "app/src/components/physic-paint/PhysicsPaintStudio.tsx"
  - "app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx"
  - "app/src/components/physic-paint/engine/PhysicsPaintCanvasMount.tsx"
  - "app/src/components/physic-paint/engine/aquarelleLayerContract.test.ts"
  - "app/src/components/physic-paint/roto/physicsPaintPhotoPlacementBake.test.ts"
  - "app/src/components/physic-paint/roto/physicsPaintPhotoPlacementBake.ts"
  - "app/src/components/physic-paint/roto/physicsPaintReferenceStampContract.test.ts"
  - "app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.ts"
  - "app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.test.ts"
  - "app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.tsx"
  - "app/src/components/physic-paint/view/PhysicsPaintPhotoPeekLayer.test.ts"
  - "app/src/components/physic-paint/view/PhysicsPaintPhotoPeekLayer.tsx"
  - "app/src/components/physic-paint/view/aquarellePhotoPeek.test.ts"
  - "app/src/components/physic-paint/view/aquarellePhotoPeek.ts"
  - "app/src/components/physic-paint/view/aquarellePhotoSource.test.ts"
  - "app/src/components/physic-paint/view/aquarellePhotoSource.ts"
  - "packages/efx-watercolor/src/bake/aquarelleBake.photoBase.test.ts"
  - "packages/efx-watercolor/src/bake/aquarelleBake.ts"
  - "packages/efx-watercolor/src/payload/photoEvent.test.ts"
  - "packages/efx-watercolor/src/payload/photoEvent.ts"
  - "packages/efx-watercolor/src/playground/Engine.ts"
  - "packages/efx-watercolor/src/playground/photoPrint.test.ts"
  - "packages/efx-watercolor/src/playground/shaders.ts"
  - "packages/efx-watercolor/src/playground/toothGate.ts"
covered_digest: "v5:sha256:4a2c6c9addf20427359854f4afb9990361b5ad57f1e154d566bf36101d319ac5"
behavior_unverified: 0
overrides_applied: 0
human_verification:
  - test: "SPEC row 1 — Photo reference loaded and visible (Show reference on), nothing applied via Paint; toggle reveal (R) and brush with the Medium response"
    expected: "the reference photo prints where the brush passes — its pixels, the tip shape and the paint's relief — no Paint needed"
    why_human: "Live UAT row (artist sign-off in the running app; project rule: no done before live UAT). SUMMARY row PENDING."
  - test: "SPEC row 2 — Same with the reference hidden (Visibility off)"
    expected: "reveal still prints the reference photo"
    why_human: "Live UAT row (artist sign-off in the running app). SUMMARY row PENDING."
  - test: "SPEC row 3 — Photo reference removed (Remove photo reference) after a Paint placement was recorded"
    expected: "reveal prints from the recorded placement (the shipped fmr law)"
    why_human: "Live UAT row (artist sign-off in the running app). SUMMARY row PENDING."
  - test: "SPEC row 4 — Reference present + a recorded Paint placement present; move the reference / change its opacity"
    expected: "the reference as it is now is what prints (reveal follows the reference)"
    why_human: "Live UAT row (artist sign-off in the running app). SUMMARY row PENDING."
  - test: "SPEC row 5 — Light pen pressure vs full pen pressure in photo reveal"
    expected: "light = faint / translucent photo; full = opaque photo (100 % over the paint)"
    why_human: "Live pen-pressure calibration is an artist judgement (pressure curve is tuned by UAT rows 5–6). SUMMARY row PENDING."
  - test: "SPEC row 6 — Repeated light-pressure passes over the same spot"
    expected: "the photo's opacity builds up locally, pass after pass, toward opaque"
    why_human: "Live UAT row (artist sign-off in the running app). SUMMARY row PENDING."
  - test: "SPEC row 7 — Hold H"
    expected: "shows the photo reference (the Show reference picture) even with Visibility off and without any Paint placement; release hides it"
    why_human: "Live UAT row (artist sign-off in the running app). SUMMARY row PENDING."
  - test: "SPEC row 8 — Hold H on a frame with a recorded placement (no reference)"
    expected: "shows the recorded placement(s) — the same photo source the reveal would print"
    why_human: "Live UAT row (artist sign-off in the running app). SUMMARY row PENDING."
  - test: "SPEC row 9 — Undo / redo, leave-reopen, Apply, Play Script bake"
    expected: "the reveal stroke (reference print + pressure opacity) replays identically — live = committed"
    why_human: "Live UAT row (artist sign-off in the running app). SUMMARY row PENDING."
  - test: "SPEC row 10 — Auto-color dropdown"
    expected: "the two rows are switch toggles (Auto-color + Photo reveal) — same behaviour: the reveal toggle never persists / never closes the menu; the Auto-color switch and options are disabled while reveal is on"
    why_human: "Live visual UAT row (artist sign-off in the running app). SUMMARY row PENDING."
  - test: "SPEC row 11 — Mode OFF afterwards, another stroke / tool"
    expected: "unchanged — every existing record and baseline byte-identical (no reference, no photoPrint → shipped bytes)"
    why_human: "Live UAT row (artist sign-off in the running app). SUMMARY row PENDING."
  - test: "SPEC row 12 — No reference and no placement"
    expected: "nothing is deposited (no crash, no Blend)"
    why_human: "Live UAT row (artist sign-off in the running app). SUMMARY row PENDING."
---

# Quick 261228-jgk Verification Report

**Phase Goal:** Read SPECS/v2.2.1/GSD-QUICK-PROMPT-16-photo-reveal-reference-print-opacity.md and implement it exactly — (1) reveal photo source reference-first with no Paint placement, recorded placements fallback, no photo event, same rule in every bake path (live = committed); (2) pen-pressure print opacity from the authored pressure (`pr` / `uEdgePress`), light = faint, repeated passes accumulate, full = 100%; (3) H hold-to-peek shows the photo reference too (regardless of Visibility) and follows the reveal photo source; (4) Auto-color dropdown rows become switch toggles (role=switch). No reference → byte-identical; shortcuts help unchanged; skill docs updated.
**Verified:** 2026-12-28T14:26:55Z
**Status:** human_needed
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
| --- | ----- | ------ | -------- |
| 1 | A photoPrint stroke deposits the document photo reference as its photo base at the play frame when a frame-aligned reference source resolves (transform, opacity, blendMode, reliefDepth, hue/saturation/contrast/exposure, projectWidth from the track) — no Paint placement needed; recorded placements are the fallback when the reference is gone; visibleInStudio does not gate the source. | ✓ VERIFIED | `app/src/components/physic-paint/view/aquarellePhotoSource.ts` (78 lines, new): `photoReferencePlacement(track, sourceRef, projectWidth)` copies all track fields (grade `?? 0`), `resolvePhotoReferencePlacementAt` reads `getDocument(layerId)?.photoReference` → null when track/verdict/projectWidth invalid → `physicPaintStore.getReferenceSourceFrameVerdict(layerId, frame)` → `photoReferencePlacement(track, verdict.ref, projectWidth)`. `visibleInStudio` appears only in comments. `AquarelleCanvasLayer.syncPhotoBase` selects `reference ? [reference] : gate === 'reveal' ? getRecordedAquarellePhotoEvents() : getAquarellePhotoEventsBefore(...)` — reference wins for both gates; key includes `efxPaintVersion.value`. 6 unit tests in `aquarellePhotoSource.test.ts` (null paths, invalid width, full placement, visibleInStudio false still resolves, grade defaults, transform by value) pass. |
| 2 | No photo reference event is recorded or synthesized: recordAquarellePhotoPlacement, the payload timeline, AQTL and the photo compositor are untouched; the frame is never composited with the photo except where the brush prints it. | ✓ VERIFIED | `git diff --stat 8d67d053b..94b8a2d75` shows `aquarelleRecordState.ts`, `toStudioStroke.ts` (AQTL v15), `brushes.ts` and the compositor files untouched; `payload/photoEvent.ts` change is additive (`AquarellePhotoSourcePlacement` type + `photoSourcePlacementSignature`); `aquarelleBake.ts` never touches `photoBaseBeforeStroke`, `activePhotosByFrame`, `compositePhotoPlacements` or `depositPhotoRelief` (bake tests cover: no synthetic photo event). |
| 3 | Live = committed: the Play Script bake, the single-frame bake and the Apply key path bind the same reference photo base for a photoPrint stroke (frame-aligned, signature-compared re-bind), byte-identical when no reference resolves. | ✓ VERIFIED | `aquarelleBake.ts`: `photoBaseReference?: (frame) => AquarellePhotoSourcePlacement | null` option, `photoBaseForStroke` returns `[reference]` for `isPhotoPrintStroke` when resolver non-null else the recorded snapshot; `bindPhotoBase` compares `pending.map(photoSourcePlacementSignature).join('\n')` against `state.photoBase.signature`; legacy frame-less bake fails closed ('photoBaseReference needs an explicit frameCount'). Wired through `bakeAquarelleScript` (`resolvePhotoReferencePlacementAt(launch.layerId, start + frame, launch.width ?? DEFAULT_PHYSICS_PAINT_CANVAS_WIDTH)`), `bakeAquarelleEventsToFrame` + `applyAquarelleEventsToKey` (optional `photoBaseReference` forwarded) and the 3 Studio closures (`target.appFrame + frame`, `appFrame + frame`, `plan.frame + frame` with ref-derived `launch`). |
| 4 | The print alpha reads the authored pen pressure (pr / uEdgePress), continuous and monotone: light press prints faint, repeated light passes accumulate toward opaque, full press prints 100%, zero pressure deposits nothing; replay is carried by the recorded AquarellePoint.p (AQTL stays v15). | ✓ VERIFIED | `toothGate.ts`: `PRINT_PRESS_POW = 2`, `printPress(p) = clamp01(p)^PRINT_PRESS_POW` (non-finite → 0). `shaders.ts`: `BRISTLE_PRINT_UNIFORMS` declares `uniform float uEdgePress;` + GLSL `printPress` twin via `glslFloat(PRINT_PRESS_POW)`; `PRINT_ALPHA = 'float a = clamp(g.shape, 0.0, 1.0) * printPress(uEdgePress) * step(1.0 / 255.0, texture(uPrintB, vUv).a);'`. `Engine.ts`: `private dabPhotoPrintPress = 0;`; `stamp` sets it from `pr` (authored `pressureOf(s, q.p)`) clamped; `bindGather` `if (this.dabPhotoPrint) gl.uniform1f(p.u.uEdgePress!, this.dabPhotoPrintPress);`; relief pass still re-binds its own `uEdgePress` after. Unit tests in `photoPrint.test.ts` (curve values, monotone sweep, clamps, NaN/Infinity → 0, GLSL pins, Engine pins) pass; `AquarellePoint.p` replay path untouched (AQTL v15). |
| 5 | The H hold-to-peek shows the document photo reference (drawReferencePlacementGraded, track opacity/transform/grade) regardless of the Visibility switch, else the recorded placements cumulatively; display-only (D-06), pointer-transparent, inert during playback. | ✓ VERIFIED | `PhysicsPaintPhotoPeekLayer.tsx`: props `layerId`, `projectWidth`; effect `const reference = props.layerId ? resolvePhotoReferencePlacementAt(props.layerId, props.currentFrame, props.projectWidth) : null; const events = reference ? [reference] : getRecordedAquarellePhotoEvents();` (no `getAquarellePhotoEventsForFrame` in file); deps include `props.layerId, props.projectWidth, efxPaintVersion.value`; `.physics-paint-photo-peek` CSS keeps `pointer-events: none`; canvas `aria-hidden="true"`; `shouldDrawPhotoPeek(held, isPlaying, count)` still gates drawing. `aquarellePhotoPeek.ts` helpers widened to `AquarellePhotoSourcePlacement`; tests pass. |
| 6 | The Auto-color dropdown's two checkbox rows are switch toggles (role=switch, aria-checked, track + knob) with the same order, labels and behaviour; no checkbox input remains in the menu. | ✓ VERIFIED | `PhysicsPaintAutoColorButton.tsx`: two `<button type="button" role="switch" aria-checked=... disabled={disabled || reveal} / disabled={disabled} class="physics-paint-photo-reference-switch physics-paint-auto-color-switch[ is-on]">` rows with `-switch-track` / `-switch-knob` / `-switch-label` spans ("Auto-color", "Photo reveal"); Auto-color onClick flips + persists + closes menu; Photo reveal onClick calls `toggleAquarellePhotoReveal()` only; no `type="checkbox"` in the component. Component tests pass (switch markup, order, aria-checked, persist/close law, disabled law, source pins). |
| 7 | The three skill docs describe the reference-first reveal photo source, the pressure-print opacity and the H peek reference; the SUMMARY carries the 12 UAT rows with Status PENDING. | ✓ VERIFIED | `.claude/skills/efx-studio-paint/SKILL.md`, `.claude/skills/efx-paint-photo-placement/SKILL.md`, `.claude/skills/efx-paint-auto-color/SKILL.md` contain `printPress`, `uEdgePress`, `resolvePhotoReferencePlacementAt`, `photoBaseReference`, `role="switch"` (keyword greps pass); `261228-jgk-SUMMARY.md` acceptance table has the 12 SPEC rows copied verbatim, all Status `PENDING`. |

**Score:** 7/7 truths verified (0 present, behavior-unverified)

### Required Artifacts

| Artifact | Expected | Status | Details |
| -------- | -------- | ------ | ------- |
| `packages/efx-watercolor/src/playground/toothGate.ts` | `printPress` + `PRINT_PRESS_POW` | ✓ VERIFIED | Exports `PRINT_PRESS_POW = 2`, `printPress(p)` (clamp01^pow, non-finite → 0); imported by shaders.ts and photoPrint.test.ts |
| `app/src/components/physic-paint/view/aquarellePhotoSource.ts` | `photoReferencePlacement` + `resolvePhotoReferencePlacementAt` | ✓ VERIFIED | 78 lines, new; exported and consumed by AquarelleCanvasLayer, PhysicsPaintPhotoPeekLayer, physicsPaintRotoPlayScriptController, PhysicsPaintStudio |
| `app/src/components/physic-paint/view/aquarellePhotoSource.test.ts` | unit tests | ✓ VERIFIED | 6 tests: null document/track/verdict, invalid projectWidth (0/NaN/-5), full placement, visibleInStudio false, grade defaults, transform by value |
| `packages/efx-watercolor/src/bake/aquarelleBake.ts` | `photoBaseReference` seam | ✓ VERIFIED | Option, `isPhotoPrintStroke`, `photoBaseForStroke`, signature-compared `bindPhotoBase`, legacy fail-closed guard; existing photoBase tests green + new cases |
| `app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.tsx` | role=switch rows | ✓ VERIFIED | Two switch buttons, track/knob/label spans, no checkbox input left |
| `.claude/skills/efx-paint-photo-placement/SKILL.md`, `.claude/skills/efx-paint-auto-color/SKILL.md`, `.claude/skills/efx-studio-paint/SKILL.md` | docs updated | ✓ VERIFIED | Keyword greps pass; diff content read |
| `.planning/quick/261228-jgk-read-specs-v2-2-1-gsd-quick-prompt-16-ph/261228-jgk-SUMMARY.md` | SUMMARY with UAT rows | ✓ VERIFIED | Exists (untracked — orchestrator docs commit pending); acceptance table rows verbatim; all PENDING |

### Key Link Verification

| From | To | Via | Status | Details |
| ---- | -- | --- | ------ | ------- |
| toothGate.printPress | shaders BRISTLE_PRINT_UNIFORMS → PRINT_ALPHA → Engine dabPhotoPrintPress bind | import + GLSL twin + uniform bind | ✓ WIRED | `import { PRINT_PRESS_POW }` in shaders.ts; `uniform float uEdgePress` + `printPress` GLSL; `PRINT_ALPHA` contains `printPress(uEdgePress)`; `bindGather` binds `p.u.uEdgePress!` in the `dabPhotoPrint` branch; relief pass re-bind still wins |
| aquarellePhotoSource.resolvePhotoReferencePlacementAt | AquarelleCanvasLayer.syncPhotoBase (live base, key includes efxPaintVersion) | import + call | ✓ WIRED | `referenceVersion = efxPaintVersion.value`, `layerId = layerIdRef.current`, `projectWidth = projectWidthRef.current`; key `frame:gate:revision:version:referenceVersion:WxH`; reference selection before the recorded selectors; `layerId`/`projectWidth` props threaded from PhysicsPaintCanvasMount and Studio `canvasMountPropsMemo` |
| aquarellePhotoSource.resolvePhotoReferencePlacementAt | PhysicsPaintPhotoPeekLayer draw effect | import + call | ✓ WIRED | `props.layerId ? resolvePhotoReferencePlacementAt(props.layerId, props.currentFrame, props.projectWidth) : null`; `reference ? [reference] : getRecordedAquarellePhotoEvents()`; `photoPeek` object in Studio carries `layerId: programMonitorLayerId, projectWidth: projectCanvasWidth` |
| aquarellePhotoSource.resolvePhotoReferencePlacementAt | physicsPaintRotoPlayScriptController photoBaseReference → aquarelleBake bindPhotoBase | import + closure + option spread | ✓ WIRED | Controller `bakeAquarelleScript` launch closure + `bakeAquarelleEventsToFrame` / `applyAquarelleEventsToKey` optional field; 3 Studio closures (`target.appFrame + frame`, `appFrame + frame`, ref-derived `launch` with `plan.frame + frame`) |
| payload/photoEvent AquarellePhotoSourcePlacement | resolvePlacements / createAquarellePhotoBaseRaster / planPhotoPeekDraws widen | type import | ✓ WIRED | `physicsPaintPhotoPlacementBake.ts` and `aquarellePhotoPeek.ts` widened to `AquarellePhotoSourcePlacement`; `AquarellePhotoEvent` remains assignable; `photoSourcePlacementSignature` used by bake `bindPhotoBase` |
| aquarelleAutoColor toggleAquarellePhotoReveal / setAquarelleAutoColorEnabled | PhysicsPaintAutoColorButton switch rows | import + onClick | ✓ WIRED | Auto-color switch calls `setAquarelleAutoColorEnabled(next)` + `persistAquarelleAutoColor()` + `setAquarelleAutoColorMenuOpen(false)`; Photo reveal switch calls `toggleAquarellePhotoReveal()` only |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| -------- | ------------- | ------ | ------------------ | ------ |
| `AquarelleCanvasLayer.syncPhotoBase` | `placements` | `resolvePhotoReferencePlacementAt` (document `photoReference` track + `getReferenceSourceFrameVerdict`) or recorded photo events | Yes — document/library store state, never a static return | ✓ FLOWING |
| `PhysicsPaintPhotoPeekLayer` | `reference` / `events` | same resolver, fallback `getRecordedAquarellePhotoEvents()` | Yes | ✓ FLOWING |
| `PhysicsPaintAutoColorButton` | `enabled` / `reveal` | `aquarelleAutoColorEnabled` / `aquarellePhotoRevealEnabled` signals | Yes | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| package build + type check | `pnpm --dir packages/efx-watercolor run build && run check` | exit 0 | ✓ PASS |
| package targeted vitest (photoPrint, photoEvent, aquarelleBake.photoBase) | `pnpm --dir packages/efx-watercolor exec vitest run src/playground/photoPrint.test.ts src/payload/photoEvent.test.ts src/bake/aquarelleBake.photoBase.test.ts` | 62/62 passed | ✓ PASS |
| package full vitest | `pnpm --dir packages/efx-watercolor exec vitest run` | 78 files, 1970 passed, 8 skipped | ✓ PASS |
| app targeted vitest (photo source, peek layer, peek, layer contract, placement bake, auto-color button) | `pnpm --dir app exec vitest run <6 files>` | 153/153 passed | ✓ PASS |
| app Studio + stamp contract tests | `pnpm --dir app exec vitest run src/components/physic-paint/PhysicsPaintStudio.test.ts src/components/physic-paint/roto/physicsPaintReferenceStampContract.test.ts` | 541/541 passed | ✓ PASS |
| app type check | `pnpm --dir app exec tsc --noEmit` | exit 0 | ✓ PASS |
| app full vitest allow-list | `pnpm --dir app exec vitest run --reporter=json --outputFile=/tmp/jgk-verif-app-vitest.json` | 11572 total, 11466 passed, 9 failed — failing files exactly the two pre-existing allow-listed files (`src/lib/projectIoFailureDialog.test.ts`, `src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts`) | ✓ PASS |

### Probe Execution

| Probe | Command | Result | Status |
| ----- | ------- | ------ | ------ |
| photo-blend | `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate photo-blend --scenario photo-blend` + `compare.mjs photo-blend` | all 12 fields equal | ✓ PASS |
| blender | `run.mjs --gate blender --scenario blender` + `compare.mjs blender` | all 12 fields equal | ✓ PASS |
| neutral-identity | `run.mjs --gate neutral-identity` + `compare.mjs neutral-identity` | all 12 fields equal | ✓ PASS |
| watercolor-50 | `run.mjs --gate watercolor-50 --scenario watercolor-50 --size 1080` + `compare.mjs watercolor-50` | all 12 fields equal | ✓ PASS |
| baselines byte-identical | `git status --porcelain -- packages/efx-watercolor/probe/medium-engine/baselines` | empty | ✓ PASS |

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ----------- | ----------- | ------ | -------- |
| jgk-01 | 261228-jgk-PLAN.md (Task 2) | Reveal photo source — reference first | ✓ SATISFIED | `aquarellePhotoSource.ts`, `AquarelleCanvasLayer.syncPhotoBase`, tests |
| jgk-02 | Task 2 | Live = committed bake seam | ✓ SATISFIED | `aquarelleBake.ts` `photoBaseReference`, controller + 3 Studio closures, tests |
| jgk-03 | Task 1 | Pen-pressure print opacity | ✓ SATISFIED | `toothGate.printPress`, `shaders.ts` `PRINT_ALPHA`/`BRISTLE_PRINT_UNIFORMS`, `Engine` `dabPhotoPrintPress`, tests |
| jgk-04 | Task 3 | Auto-color switch toggles | ✓ SATISFIED | `PhysicsPaintAutoColorButton.tsx` role=switch rows, tests |
| jgk-05 | Task 2 | H peek reference | ✓ SATISFIED | `PhysicsPaintPhotoPeekLayer.tsx` reference-first effect, tests |
| jgk-06 | Task 3 | Docs + gates + SUMMARY | ✓ SATISFIED | 3 SKILL.md keyword greps, gate chain green, SUMMARY with 12 rows PENDING |

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| — | — | None — no unreferenced TBD/FIXME/XXX debt markers in any changed file; no stub; no hollow prop (data flow traced) | — | — |

### Human Verification Required

All 12 SPEC acceptance rows (`SPECS/v2.2.1/GSD-QUICK-PROMPT-16-photo-reveal-reference-print-opacity.md` lines 100–113) are recorded verbatim in `261228-jgk-SUMMARY.md` with Status PENDING. Automated verification is not live UAT; the project rule is no done before live UAT. Items:

1. **SPEC row 1 — Reference-loaded reveal print.** Test: Photo reference loaded and visible (Show reference on), nothing applied via Paint; toggle reveal (R) and brush with the Medium response. Expected: the reference photo prints where the brush passes — its pixels, the tip shape and the paint's relief — no Paint needed.
2. **SPEC row 2 — Visibility off.** Test: Same with the reference hidden (Visibility off). Expected: reveal still prints the reference photo.
3. **SPEC row 3 — Reference removed after Paint placement.** Test: Photo reference removed (Remove photo reference) after a Paint placement was recorded. Expected: reveal prints from the recorded placement (the shipped fmr law).
4. **SPEC row 4 — Reference edits follow.** Test: Reference present + a recorded Paint placement present; move the reference / change its opacity. Expected: the reference as it is now is what prints (reveal follows the reference).
5. **SPEC row 5 — Pressure softness.** Test: Light pen pressure vs full pen pressure in photo reveal. Expected: light = faint / translucent photo; full = opaque photo (100 % over the paint).
6. **SPEC row 6 — Pass accumulation.** Test: Repeated light-pressure passes over the same spot. Expected: the photo's opacity builds up locally, pass after pass, toward opaque.
7. **SPEC row 7 — H peek shows reference.** Test: Hold H. Expected: shows the photo reference (the Show reference picture) even with Visibility off and without any Paint placement; release hides it.
8. **SPEC row 8 — H peek recorded fallback.** Test: Hold H on a frame with a recorded placement (no reference). Expected: shows the recorded placement(s) — the same photo source the reveal would print.
9. **SPEC row 9 — Replay live = committed.** Test: Undo / redo, leave-reopen, Apply, Play Script bake. Expected: the reveal stroke (reference print + pressure opacity) replays identically — live = committed.
10. **SPEC row 10 — Switch toggles.** Test: Auto-color dropdown. Expected: the two rows are switch toggles (Auto-color + Photo reveal) — same behaviour: the reveal toggle never persists / never closes the menu; the Auto-color switch and options are disabled while reveal is on.
11. **SPEC row 11 — No regression.** Test: Mode OFF afterwards, another stroke / tool. Expected: unchanged — every existing record and baseline byte-identical (no reference, no photoPrint → shipped bytes).
12. **SPEC row 12 — No source.** Test: No reference and no placement. Expected: nothing is deposited (no crash, no Blend).

### Gaps Summary

No gaps found. All 7 must-have truths are VERIFIED against the codebase, all artifacts substantive and wired, all 6 key links WIRED, no blocker anti-patterns, no debt markers. The deterministic gates are green: package build/check/full vitest (1970 passed, 8 skipped), app tsc clean, app targeted suites 153/153 + 541/541, app full vitest with only the two pre-existing allow-listed failing files, all four probe compares at "all 12 fields equal", and the probe baselines byte-identical.

Non-blocking observations:
- The four probes do not exercise the `photoPrint` tool (probe scenarios are photo-blend / blender / neutral-identity / watercolor-50); the print shader path is proven by source pin tests (`photoPrint.test.ts`) and static GLSL review, not by a headless probe run.
- The two pre-existing failing app test files (`src/lib/projectIoFailureDialog.test.ts`, `src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts`) are outside this quick's scope.
- Deviation from PLAN (accepted): `physicsPaintReferenceStampContract.test.ts` pin moved to `AquarellePhotoSourcePlacement` — a test-pin update matching the widened payload type.
- `261228-jgk-SUMMARY.md` is untracked; the orchestrator commits it.

Overall status is `human_needed` because the 12 SPEC live UAT rows remain PENDING artist sign-off.

---

_Verified: 2026-12-28T14:26:55Z_
_Verifier: Claude (gsd-verifier)_
