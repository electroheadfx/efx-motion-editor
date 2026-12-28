---
phase: 261228-qv5-read-specs-v2-2-1-gsd-quick-prompt-19-ph
verified: 2026-12-28T19:04:44Z
status: human_needed
score: 5/5 must-haves verified
covered_files: [
  ".claude/skills/efx-paint-auto-color/SKILL.md",
  ".claude/skills/efx-paint-photo-placement/SKILL.md",
  ".planning/quick/261228-qv5-read-specs-v2-2-1-gsd-quick-prompt-19-ph/261228-qv5-PLAN.md",
  ".planning/quick/261228-qv5-read-specs-v2-2-1-gsd-quick-prompt-19-ph/261228-qv5-SUMMARY.md",
  "app/src/components/physic-paint/PhysicsPaintStudio.test.ts",
  "app/src/components/physic-paint/PhysicsPaintStudio.tsx",
  "app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx",
  "app/src/components/physic-paint/engine/aquarelleLayerContract.test.ts",
  "app/src/components/physic-paint/physicsPaintStudio.css",
  "app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.photoBake.test.ts",
  "app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.ts",
  "app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.test.ts",
  "app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.tsx",
  "app/src/components/physic-paint/view/PhysicsPaintCanvasActionStack.test.ts",
  "app/src/components/physic-paint/view/PhysicsPaintCanvasActionStack.tsx",
  "app/src/components/physic-paint/view/PhysicsPaintPalette.test.ts",
  "app/src/components/physic-paint/view/PhysicsPaintRightPanel.test.ts",
  "app/src/components/physic-paint/view/PhysicsPaintStudioView.tsx",
  "app/src/components/physic-paint/view/aquarelleAutoColor.test.ts",
  "app/src/components/physic-paint/view/aquarelleAutoColor.ts",
  "app/src/components/physic-paint/view/aquarellePhotoSource.test.ts",
  "app/src/components/physic-paint/view/aquarellePhotoSource.ts",
  "app/src/lib/paintPreferences.autoColor.test.ts",
  "app/src/lib/paintPreferences.ts",
  "packages/efx-watercolor/src/bake/aquarelleBake.photoBase.test.ts",
  "packages/efx-watercolor/src/bake/aquarelleBake.ts"
]
covered_digest: "v5:sha256:8fc643619c94b67051ee3981081f383b7fe26686d83bbdf34c1a178b8910b73a"
behavior_unverified: 0
overrides_applied: 0
human_verification:
  - test: "Open the Auto-color dropdown"
    expected: "two tabs — 'Auto color' and 'Photo reveal' (sidebar tab look); the active tab is the current mode; selecting a tab activates its mode and shows only its settings; the menu stays open on a tab switch"
    why_human: "Visual appearance (sidebar tab look scoped to the 184 px menu) and live interaction need the artist's eye — component tests pin the render tree and callbacks, not the pixels"
  - test: "Auto color tab"
    expected: "only the Auto-color settings: sample size 2/4/16 px, source Canvas/Photo, Re-sample"
    why_human: "Live rendered dropdown content; component tests pin it but the artist sign-off is the acceptance"
  - test: "Photo reveal tab"
    expected: "only the Photo-reveal settings: the Photo opacity override row"
    why_human: "Live rendered dropdown content; artist sign-off is the acceptance"
  - test: "Photo reference Opacity e.g. 40 %; photo reveal (R) with the Medium response"
    expected: "the photo reveals at the compositing opacity (40 %) — today's law unchanged"
    why_human: "Paint look / opacity on the real canvas"
  - test: "Auto-color dropdown: set the Photo opacity override to 100; paint photo reveal over the photo"
    expected: "the photo reveals at full strength (100 %) — the projection/ghost stays at 40 %"
    why_human: "Paint look on the real canvas; the ghost/compositing must stay visibly at 40 %"
  - test: "Override at e.g. 60; paint, then several passes"
    expected: "the reveal paints at the override opacity; the compositing stays at 40 %"
    why_human: "Paint look over repeated passes"
  - test: "Override 0"
    expected: "the reveal deposits nothing (empty photo base)"
    why_human: "Paint result on the real canvas"
  - test: "Default reset (follow the compositing)"
    expected: "the row reads the compositing opacity again; the reveal paints at 40 % as in row 4"
    why_human: "Live interaction + paint look"
  - test: "Hold H (peek) with an override active"
    expected: "the peek shows the photo at the compositing opacity (unchanged)"
    why_human: "Real-time hold-to-peek overlay"
  - test: "Undo / redo, leave-reopen, Apply, Play Script bake"
    expected: "the reveal strokes replay with the same opacity (the bake reads the same override)"
    why_human: "End-to-end session / bake flow; probe baselines prove only the un-overridden default law"
  - test: "Change the override after painting (re-render / re-bake)"
    expected: "the re-render reflects the current override (a paint setting read at build time, like the reference itself)"
    why_human: "Live re-render flow"
  - test: "Trigger button, bare R, manual colour pick"
    expected: "unchanged — the three-mode cycle, the trigger toggle, the manual pick's reveal clear; existing records byte-identical"
    why_human: "Live keyboard/pointer interaction flow"
---

# Phase 261228-qv5: Photo-reveal opacity override + two-tab Auto-color dropdown — Verification Report

**Phase Goal:** Read SPECS/v2.2.1/GSD-QUICK-PROMPT-19-photo-reveal-opacity-override.md and implement it exactly — (1) rework the Auto-color dropdown into two tabs (Auto color | Photo reveal) using the sidebar tab idiom; (2) a paint-only opacity override for the photo-reveal paint (persisted pref `photoRevealOpacity`, `SliderStepper` row 'Photo opacity' with Default reset); the reveal photo base (live syncPhotoBase + every bake path) uses the override through one shared placement mapping, live = committed; the compositing keeps the placement opacity; default/follow byte-identical; tests + skill docs.
**Verified:** 2026-12-28T19:04:44Z
**Status:** human_needed
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
| --- | ------- | ------ | -------- |
| 1 | Two-tab Auto-color dropdown: one `role=tablist` strip with two `role=tab` buttons ('Auto color' / 'Photo reveal', `aria-selected`, `.active`), exactly one rendered `role=tabpanel`; active tab mirrors the mode; Auto color activates `setAquarelleAutoColorEnabled(true)` + `persistAquarelleAutoColor()`; Photo reveal activates `setAquarellePhotoRevealEnabled(true)` only (session-only); menu stays open on tab switch; each tab shows only its settings; old mode switch removed; trigger, bare R, Escape / outside-click close, mixed-case labels unchanged | ✓ VERIFIED | `PhysicsPaintAutoColorButton.tsx:152-180` (tablist + two tabs with aria-selected/.active), `181-273` (one rendered tabpanel per state: Photo reveal = Photo opacity SliderStepper + Default reset; Auto color = grid px row / source row / Re-sample), `187-210` (SliderStepper + Default reset). Tests: `PhysicsPaintAutoColorButton.test.ts` 26 passed (tab roles, both activation laws, menu stays open, per-tab exclusivity, old switch absent, COMPONENT_SOURCE + CSS pins). Greps: 0 `role="switch"`, 0 `physics-paint-photo-reference-mode-switch`, 0 `type="checkbox"`, 0 `toggleAquarellePhotoReveal` in the component. CSS scoped blocks `physicsPaintStudio.css:2242-2265` (after the base sidebar rules at 2134-2210; compound specificity wins), reset-button selector list `8051-8085`. |
| 2 | Persisted `photoRevealOpacity` (0..100 int or null = follow) + `normalizeAutoColorPhotoRevealOpacity` + key in `paintPreferences.ts` load/save; signal `aquarellePhotoRevealOpacity` + compare-then-write `setAquarellePhotoRevealOpacity` hydrated and persisted (5-field); Photo reveal tab `SliderStepper` 'Photo opacity' (ariaLabel 'Photo reveal opacity override', 0..100 step 1 precision 0, disabled only by `disabled`, onChange no save, onCommit persists); follow value via `photoRevealFollowOpacityPercent` (reference -> last recorded -> null -> 0); Default resets null + persists (disabled while following); `photoRevealFollowOpacity` threaded Studio -> View -> ActionStack -> Button reading `efxPaintVersion` + `aquarelleStrokesRevision` | ✓ VERIFIED | `paintPreferences.ts:83-144` (field, key `'photoRevealOpacity'`, normalize 117-122, load/save); `aquarelleAutoColor.ts:63` (signal), `145-149` (normalize + compare-then-write), `222` (hydrate), `240` (persist 5-field); `aquarellePhotoSource.ts:108-116` (follow helper); `PhysicsPaintAutoColorButton.tsx:187-210` (slider value `photoRevealOpacity ?? photoRevealFollowOpacity ?? 0`, Default); `PhysicsPaintStudio.tsx:14119-14126` (viewModel IIFE with two void signal reads + helper call); `PhysicsPaintStudioView.tsx:554,603,697`; `PhysicsPaintCanvasActionStack.tsx:68,86,131`. Tests passed: `paintPreferences.autoColor.test.ts` 10, `aquarelleAutoColor.test.ts` 26, `aquarellePhotoSource.test.ts` 12, `PhysicsPaintAutoColorButton.test.ts` 26, `PhysicsPaintStudio.test.ts` 536. |
| 3 | Override feeds ONLY the reveal photo base through one shared pure `applyPhotoRevealOpacity` (null -> same array; set -> copies with `opacity = clamp(pct/100,0,1)`, originals untouched); live `syncPhotoBase` reads `aquarellePhotoRevealOpacity.value`, appends `':' + (photoOpacity ?? 'follow')` after height, calls `engine.setPhotoBase(builder(applyPhotoRevealOpacity(placements, photoOpacity)))`; Play + Apply bake sites wrap `createAquarellePhotoBaseRaster` with `applyPhotoRevealOpacity(placements, aquarellePhotoRevealOpacity.peek())` and conditionally supply `photoBasePickupRaster` (un-overridden builder); `aquarelleBake` binds `setUnderlay(pickup, false)` for the pickup and `setPhotoBase(raster)` for the overridden raster on timed + legacy paths, absent option -> shipped same-raster bind, pickup without base fails closed at both precondition sites; ghost, compositor/bake, H peek, Photo Reference dialog Opacity, payload/AQTL untouched | ✓ VERIFIED | `aquarellePhotoSource.ts:94-101`; `AquarelleCanvasLayer.tsx:1252,1274-1279,1301`; `physicsPaintRotoPlayScriptController.ts:43-44` imports, `2744-2760` (Play), `4402-4418` (Apply); `aquarelleBake.ts:282-288` (option), `713-716` + `1524-1527` (preconditions), `1159-1168` (timed bind), `1621-1630` (legacy bind). Tests passed: `aquarelleBake.photoBase.test.ts` 29 (4 pickup-split tests incl. null pickup, absent option, precondition on both paths, order before replay), `aquarelleLayerContract.test.ts` 39 (sync key/call + order after height + negatives), `physicsPaintRotoPlayScriptController.photoBake.test.ts` 3 (count-2 pins + imports). Untouched paths: `git diff --name-only 574f79433..304726a3e` empty for `PhysicsPaintReferenceGhost.ts`, `aquarellePhotoPeek.ts`, `PhysicsPaintPhotoPeekLayer.tsx`, `physicsPaintPhotoPlacementBake.ts`, `PhysicsPaintPhotoReferenceDialog.tsx`, `packages/efx-watercolor/src/payload/`. |
| 4 | Parity & tests: all listed pins moved/added; mock shapes `photoRevealOpacity: null` in RightPanel/Palette tests; package build/check/vitest, app tsc, probes byte-identical | ✓ VERIFIED | Ran: package `vitest run src/bake/aquarelleBake.photoBase.test.ts` 29 passed; package `run check` exit 0; app tests: paintPreferences 10 + aquarelleAutoColor 26 + aquarellePhotoSource 12 + layerContract 39 + controller.photoBake 3 (90 passed), PhysicsPaintAutoColorButton 26, CanvasActionStack 14, RightPanel 45, Palette 13, PhysicsPaintStudio 536; `tsc --noEmit` exit 0; mock hygiene greps `photoRevealOpacity: null` present (RightPanel 1, Palette 1). `git status --porcelain -- packages/efx-watercolor/probe/medium-engine/baselines` empty. |
| 5 | Skill docs (efx-paint-photo-placement, efx-paint-auto-color) carry the two-tab dropdown + Photo opacity row + paint-only override law; SUMMARY carries the 12 SPEC UAT rows verbatim, all PENDING | ✓ VERIFIED | Skill greps: `photoRevealOpacity` + `photoBasePickupRaster` in photo-placement SKILL (lines 209-251), `photoRevealOpacity` + `Photo opacity` + `tablist` in auto-color SKILL (lines 186-207); SUMMARY node check passed ("UAT rows verbatim + 12 PENDING": exact `| # | Scenario | Expected | Status |` header, 12 rows verbatim from SPEC lines 96-107, 12 `| PENDING |` cells). |

**Score:** 5/5 truths verified (0 present, behavior-unverified)

### Required Artifacts

| Artifact | Expected | Status | Details |
| -------- | -------- | ------ | ------- |
| `app/src/lib/paintPreferences.ts` | `photoRevealOpacity` field, key, `normalizeAutoColorPhotoRevealOpacity`, load/save | ✓ VERIFIED | lines 88, 95, 117-122, 124-144; tests 10 passed |
| `app/src/components/physic-paint/view/aquarelleAutoColor.ts` | `aquarellePhotoRevealOpacity` signal + setter + hydrate/persist | ✓ VERIFIED | lines 63, 145-149, 222, 240; tests 26 passed |
| `app/src/components/physic-paint/view/aquarellePhotoSource.ts` | `applyPhotoRevealOpacity` + `photoRevealFollowOpacityPercent` | ✓ VERIFIED | lines 94-101, 108-116; tests 12 passed |
| `app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx` | `syncPhotoBase` reads override, key embeds it, overridden placements | ✓ VERIFIED | lines 1252, 1274-1279, 1301; contract tests 39 passed |
| `packages/efx-watercolor/src/bake/aquarelleBake.ts` | `photoBasePickupRaster` option, precondition, bind split (timed + legacy) | ✓ VERIFIED | lines 282-288, 713-716, 1159-1168, 1524-1527, 1621-1630; tests 29 passed; dist rebuilt 20:01 after src 19:49 and contains `photoBasePickupRaster` |
| `app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.ts` | wrapped `photoBaseRaster` + conditional `photoBasePickupRaster` at Play and Apply | ✓ VERIFIED | lines 2744-2760, 4402-4418; controller pins 3 passed |
| `app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.tsx` | two-tab strip + Photo opacity row + Default reset | ✓ VERIFIED | lines 152-273; tests 26 passed |
| `app/src/components/physic-paint/physicsPaintStudio.css` | scoped tab rules + reset button class on geometry-reset rules | ✓ VERIFIED | lines 2242-2265 and 8051-8085 |
| `PhysicsPaintStudio.tsx`, `view/PhysicsPaintStudioView.tsx`, `view/PhysicsPaintCanvasActionStack.tsx` | `photoRevealFollowOpacity` thread | ✓ VERIFIED | Studio 14119-14126; View 554/603/697; ActionStack 68/86/131 |
| `.claude/skills/efx-paint-photo-placement/SKILL.md`, `.claude/skills/efx-paint-auto-color/SKILL.md` | qv5 law docs | ✓ VERIFIED | keyword greps pass |
| `.planning/quick/261228-qv5-.../261228-qv5-SUMMARY.md` | SUMMARY with 12 UAT rows PENDING | ✓ VERIFIED | node verbatim check passed |

### Key Link Verification

| From | To | Via | Status | Details |
| ---- | -- | --- | ------ | ------- |
| `aquarellePhotoRevealOpacity` signal | `applyPhotoRevealOpacity` -> `AquarelleCanvasLayer.syncPhotoBase` + controller bake sites | signal read in tick (`photoOpacity`), key `(photoOpacity ?? 'follow')`, `setPhotoBase(builder(applyPhotoRevealOpacity(placements, photoOpacity)))`; bake peek wrappers + pickup spread | ✓ WIRED | `AquarelleCanvasLayer.tsx:1252,1274-1279,1301`; controller `2744-2760`, `4402-4418`; source-pin tests pass |
| paintPreferences `photoRevealOpacity` (load/save/normalize) | `aquarelleAutoColor` hydrate/persist -> `PhysicsPaintAutoColorButton` Photo opacity row + Default | `loadAutoColorPreferences` -> `hydrateAquarelleAutoColorOnce` -> signal -> slider; onChange setter, onCommit persist; Default null + persist | ✓ WIRED | `aquarelleAutoColor.ts:222,240`; component 187-210; tests pass |
| `aquarelleBake` bind + legacy bind | `setUnderlay(pickup, false)` / `setPhotoBase(raster)` | `photoBasePickupRaster` split; absent option keeps same-raster bind | ✓ WIRED | `aquarelleBake.ts:1159-1168, 1621-1630`; tests 29 pass |
| Studio viewModel `photoRevealFollowOpacity` | View -> ActionStack -> Button | Studio IIFE (efxPaintVersion + aquarelleStrokesRevision void reads; `photoRevealFollowOpacityPercent(resolvePhotoReferencePlacementAt(...), getRecordedAquarellePhotoEvents())`) | ✓ WIRED | `PhysicsPaintStudio.tsx:14119-14126`; View 554/603/697; ActionStack 68/86/131; wiring pins in Studio/ActionStack tests pass |
| Button tab strip (`role=tablist/tab/tabpanel`) | `aquarellePhotoRevealEnabled` / `setAquarelleAutoColorEnabled` / `setAquarellePhotoRevealEnabled` + `persistAquarelleAutoColor` | onClick handlers; `aria-selected`/`.active` mirror `reveal` | ✓ WIRED | component 152-180; tests pass |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| -------- | ------------- | ------ | ------------------ | ------ |
| `PhysicsPaintAutoColorButton` Photo opacity row | `photoRevealOpacity` | `aquarellePhotoRevealOpacity.value` <- `hydrateAquarelleAutoColorOnce()` <- `loadAutoColorPreferences()`; edited back through `setAquarellePhotoRevealOpacity` + `persistAquarelleAutoColor` | Yes | ✓ FLOWING |
| `PhysicsPaintAutoColorButton` follow display | `photoRevealFollowOpacity` prop | `PhysicsPaintStudio` viewModel: `photoRevealFollowOpacityPercent(resolvePhotoReferencePlacementAt(launchContext.layerId, currentFrame, projectCanvasWidth), getRecordedAquarellePhotoEvents())` (subscribes `efxPaintVersion` + `aquarelleStrokesRevision`) | Yes | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| Package photoBase bake split | `pnpm --dir packages/efx-watercolor exec vitest run src/bake/aquarelleBake.photoBase.test.ts` | 29 passed | ✓ PASS |
| Pref + signal + placement helper + layer contract + controller bake tests | `pnpm --dir app exec vitest run src/lib/paintPreferences.autoColor.test.ts src/components/physic-paint/view/aquarelleAutoColor.test.ts src/components/physic-paint/view/aquarellePhotoSource.test.ts src/components/physic-paint/engine/aquarelleLayerContract.test.ts src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.photoBake.test.ts` | 90 passed (5 files) | ✓ PASS |
| Dropdown + action stack + mock hygiene tests | `pnpm --dir app exec vitest run src/components/physic-paint/view/PhysicsPaintAutoColorButton.test.ts src/components/physic-paint/view/PhysicsPaintCanvasActionStack.test.ts src/components/physic-paint/view/PhysicsPaintRightPanel.test.ts src/components/physic-paint/view/PhysicsPaintPalette.test.ts` | 98 passed (AutoColorButton 26, ActionStack 14, RightPanel 45, Palette 13) | ✓ PASS |
| Studio viewModel thread test | `pnpm --dir app exec vitest run src/components/physic-paint/PhysicsPaintStudio.test.ts` | 536 passed | ✓ PASS |
| Package typecheck | `pnpm --dir packages/efx-watercolor run check` | exit 0 | ✓ PASS |
| App typecheck | `pnpm --dir app exec tsc --noEmit` | exit 0 | ✓ PASS |
| Old mode switch absent | greps `role="switch"`, `physics-paint-photo-reference-mode-switch`, `type="checkbox"`, `toggleAquarellePhotoReveal` in component | all 0 | ✓ PASS |
| SUMMARY UAT rows verbatim + 12 PENDING | node check against SPEC | "UAT rows verbatim + 12 PENDING" | ✓ PASS |
| Baselines untouched | `git status --porcelain -- packages/efx-watercolor/probe/medium-engine/baselines` | empty | ✓ PASS |

### Probe Execution

| Probe | Command | Result | Status |
| ----- | ------- | ------ | ------ |
| neutral-identity | `run.mjs --gate neutral-identity` + `compare.mjs neutral-identity` | digests d2bd637a / 291d4a11 / 6ba88334 / 13b8af1d; RESULT: PASS — all 12 fields equal | ✓ PASS |
| photo-blend | `run.mjs --gate photo-blend --scenario photo-blend` + `compare.mjs photo-blend` | digests 2ef0cde0 / 72bd70df / 97c0dc09 / 44e9fa5b; RESULT: PASS — all 12 fields equal | ✓ PASS |
| blender | `run.mjs --gate blender --scenario blender` + `compare.mjs blender` | digests 1a37a3b7 / 29531877 / 1ed9fa19 / 86c49bbb; RESULT: PASS — all 12 fields equal | ✓ PASS |
| watercolor-50 | `run.mjs --gate watercolor-50 --scenario watercolor-50 --size 1080` + `compare.mjs watercolor-50` | digests 2b4a86d7 / 7f56e401 / bc74be59 / 432f3a3f; RESULT: PASS — all 12 fields equal | ✓ PASS |

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ----------- | ----------- | ------ | -------- |
| qv5-01 | Plan 01 Task 2 | two-tab dropdown (Auto color / Photo reveal) with sidebar tab idiom, activation laws, menu stays open, per-tab settings, old mode switch removed | ✓ SATISFIED | `PhysicsPaintAutoColorButton.tsx:152-273`; 26 component tests; CSS 2242-2265 |
| qv5-02 | Plan 01 Tasks 1 + 2 | `photoRevealOpacity` pref + signal + Photo opacity row + Default reset + follow thread | ✓ SATISFIED | `paintPreferences.ts:83-144`, `aquarelleAutoColor.ts:63,145-149,222,240`, `aquarellePhotoSource.ts:108-116`, button 187-210, Studio 14119-14126; tests green |
| qv5-03 | Plan 01 Task 1 | override scope — reveal photo base only (helper + live key + bake wrappers + pickup split + fail-closed precondition), compositing untouched | ✓ SATISFIED | `aquarellePhotoSource.ts:94-101`, `AquarelleCanvasLayer.tsx:1252-1301`, controller 2744-2760/4402-4418, `aquarelleBake.ts:282-288,713-716,1159-1168,1524-1527,1621-1630`; tests + probes |
| qv5-04 | Plan 01 Tasks 1 + 2 + 3 | parity & tests (pins moved/added, mock shapes, gate chain) | ✓ SATISFIED | tests above + tsc + package check + probes + baselines empty |
| qv5-05 | Plan 01 Task 3 | skill docs + SUMMARY with 12 UAT rows PENDING | ✓ SATISFIED | skill greps; SUMMARY node verbatim check |

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| — | — | None — debt-marker scan (TODO / FIXME / XXX / TBD) clean across all modified files and the skill diffs; no stub or placeholder introduced | — | — |

### Human Verification Required

### 1. Open the Auto-color dropdown

**Test:** Open the Auto-color dropdown.
**Expected:** two tabs — `Auto color` and `Photo reveal` (sidebar tab look); the active tab is the current mode; selecting a tab activates its mode and shows only its settings; the menu stays open on a tab switch.
**Why human:** visual appearance (sidebar tab look scoped to the 184 px menu) and live interaction.

### 2. Auto color tab

**Test:** Select the Auto color tab.
**Expected:** only the Auto-color settings: sample size 2/4/16 px, source Canvas/Photo, Re-sample.
**Why human:** live rendered dropdown content.

### 3. Photo reveal tab

**Test:** Select the Photo reveal tab.
**Expected:** only the Photo-reveal settings: the Photo opacity override row.
**Why human:** live rendered dropdown content.

### 4. Default reveal at compositing opacity

**Test:** Photo reference Opacity e.g. 40 %; photo reveal (R) with the Medium response.
**Expected:** the photo reveals at the compositing opacity (40 %) — today's law unchanged.
**Why human:** paint look on the real canvas.

### 5. Override 100

**Test:** Auto-color dropdown: set the Photo opacity override to 100; paint photo reveal over the photo.
**Expected:** the photo reveals at full strength (100 %) — the projection/ghost stays at 40 %.
**Why human:** paint look; ghost must stay visibly at 40 %.

### 6. Override 60, several passes

**Test:** Override at e.g. 60; paint, then several passes.
**Expected:** the reveal paints at the override opacity; the compositing stays at 40 %.
**Why human:** paint look over repeated passes.

### 7. Override 0

**Test:** Override 0; paint photo reveal.
**Expected:** the reveal deposits nothing (empty photo base).
**Why human:** paint result on the real canvas.

### 8. Default reset

**Test:** Default reset (follow the compositing).
**Expected:** the row reads the compositing opacity again; the reveal paints at 40 % as in row 4.
**Why human:** live interaction + paint look.

### 9. H peek with override active

**Test:** Hold H (peek) with an override active.
**Expected:** the peek shows the photo at the compositing opacity (unchanged).
**Why human:** real-time hold-to-peek overlay.

### 10. Undo / redo, leave-reopen, Apply, Play Script bake

**Test:** Undo / redo, leave-reopen, Apply, Play Script bake with an override set.
**Expected:** the reveal strokes replay with the same opacity (the bake reads the same override).
**Why human:** end-to-end session / bake flow; probes prove only the un-overridden default law.

### 11. Change the override after painting

**Test:** Change the override after painting (re-render / re-bake).
**Expected:** the re-render reflects the current override (a paint setting read at build time, like the reference itself).
**Why human:** live re-render flow.

### 12. Trigger button, bare R, manual colour pick

**Test:** Trigger button, bare R, manual colour pick.
**Expected:** unchanged — the three-mode cycle, the trigger toggle, the manual pick's reveal clear; existing records byte-identical.
**Why human:** live keyboard/pointer interaction flow.

### Gaps Summary

No programmatic gaps: all five must-have truths are verified, all artifacts exist/are substantive/are wired, all key links are wired, the debt-marker scan is clean, all targeted tests pass (package photoBase 29, app 90 + 98 + 536), app tsc and package check exit 0, the four probe pairs equal their baselines, and the baselines are byte-identical. Status is `human_needed` because the phase's acceptance is the 12 SPEC live UAT rows (visual tab look, live paint opacity override, H peek, replay/bake parity, unchanged trigger/R/pick) — all awaiting the artist's sign-off per the SUMMARY.

---

_Verified: 2026-12-28T19:04:44Z_
_Verifier: Claude (gsd-verifier)_
