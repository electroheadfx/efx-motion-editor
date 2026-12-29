---
phase: 261229-m9x-photo-spray-follow-up-uat-approved-26122
verified: 2026-12-29T16:04:44Z
status: human_needed
score: 7/7 must-haves verified
covered_files:
  - ".claude/skills/efx-paint-auto-color/SKILL.md"
  - ".claude/skills/efx-paint-solid-bristle/SKILL.md"
  - ".claude/skills/efx-paint-solid-bristle/references/photo-tips.md"
  - ".planning/quick/261229-m9x-photo-spray-follow-up-uat-approved-26122/261229-m9x-PLAN.md"
  - ".planning/quick/261229-m9x-photo-spray-follow-up-uat-approved-26122/261229-m9x-SUMMARY.md"
  - "app/src/assets/brush-tips/manifest.json"
  - "app/src/assets/brush-tips/oil-large.mask"
  - "app/src/components/physic-paint/PhysicsPaintStudio.test.ts"
  - "app/src/components/physic-paint/PhysicsPaintStudio.tsx"
  - "app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx"
  - "app/src/components/physic-paint/performance/scriptTimelineCodec.colorStops.test.ts"
  - "app/src/components/physic-paint/performance/scriptTimelineCodec.photo.test.ts"
  - "app/src/components/physic-paint/performance/scriptTimelineCodec.photoTips.test.ts"
  - "app/src/components/physic-paint/performance/scriptTimelineCodec.test.ts"
  - "app/src/components/physic-paint/performance/scriptTimelineCodec.ts"
  - "app/src/components/physic-paint/performance/studioScriptSnapshotCodec.test.ts"
  - "app/src/components/physic-paint/physicsPaintStudio.css"
  - "app/src/components/physic-paint/roto/physicsPaintRotoDuplicateScript.ts"
  - "app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.ts"
  - "app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.test.ts"
  - "app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.ts"
  - "app/src/components/physic-paint/snapshot/studioScriptSnapshotController.test.ts"
  - "app/src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts"
  - "app/src/components/physic-paint/view/AquarelleGlobalsPanel.tsx"
  - "app/src/components/physic-paint/view/AquarelleParamsPanel.test.tsx"
  - "app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.test.ts"
  - "app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.tsx"
  - "app/src/components/physic-paint/view/PhysicsPaintDetachedTabModal.tsx"
  - "app/src/components/physic-paint/view/PhysicsPaintRightPanel.test.ts"
  - "app/src/components/physic-paint/view/PhysicsPaintRightPanel.tsx"
  - "app/src/components/physic-paint/view/WatercolorModuleSection.tsx"
  - "app/src/components/physic-paint/view/aquarelleAutoColor.test.ts"
  - "app/src/components/physic-paint/view/aquarelleAutoColor.ts"
  - "app/src/components/physic-paint/view/aquarelleParamVisibility.test.ts"
  - "app/src/components/physic-paint/view/aquarelleParamVisibility.ts"
  - "app/src/components/physic-paint/view/aquarelleRecordState.photoTipsRecord.test.ts"
  - "app/src/components/physic-paint/view/aquarelleRecordState.ts"
  - "app/src/components/physic-paint/view/aquarelleStrokeSelection.ts"
  - "app/src/components/physic-paint/view/panelSplitShell.test.tsx"
  - "packages/efx-watercolor/probe/medium-engine/baselines/photo-tips.json"
  - "packages/efx-watercolor/probe/medium-engine/harness.test.ts"
  - "packages/efx-watercolor/probe/medium-engine/probe.ts"
  - "packages/efx-watercolor/probe/medium-engine/run.mjs"
  - "packages/efx-watercolor/src/payload/codec.ts"
  - "packages/efx-watercolor/src/payload/photoTips.test.ts"
  - "packages/efx-watercolor/src/payload/toStudioStroke.ts"
  - "packages/efx-watercolor/src/playground/Engine.ts"
  - "packages/efx-watercolor/src/playground/brushBridge.test.ts"
  - "packages/efx-watercolor/src/playground/brushBridge.ts"
  - "packages/efx-watercolor/src/playground/brushes.ts"
  - "packages/efx-watercolor/src/playground/coverage.test.ts"
  - "packages/efx-watercolor/src/playground/coverageLifecycle.test.ts"
  - "packages/efx-watercolor/src/playground/edgeRidge.test.ts"
  - "packages/efx-watercolor/src/playground/enginePhotoTips.test.ts"
  - "packages/efx-watercolor/src/playground/photoPrint.test.ts"
  - "packages/efx-watercolor/src/playground/pressureThickness.test.ts"
  - "packages/efx-watercolor/src/playground/relief.test.ts"
  - "packages/efx-watercolor/src/playground/scattering.test.ts"
covered_digest: "v5:sha256:c9097a7cee3a1be88ed913eed1a3e5372540a99c9114b71026c80cb7b7adf9d2"
behavior_unverified: 0
overrides_applied: 0
human_verification:
  - test: "UAT row 1 — open the Auto-color dropdown"
    expected: "three tabs Auto color | Photo reveal | Photo spray; selecting Photo spray activates the mode; the trigger click still only opens/closes the menu; the trigger shows the violet Photo spray cue"
    why_human: "Live UAT row (artist sign-off in the running app; project rule: no done before live UAT). SUMMARY rows PENDING. Programmatic checks cover the tablist, the disabled logic and the cue class; the visual/interaction acceptance is the artist's."
  - test: "UAT row 2 — Photo spray panel"
    expected: "sliders Dabs (2..8), Spread (0..100 %), Size jitter (0..100 %), Rotation jitter (0..100 %), Opacity jitter (0..100 %) live in the Photo spray tab; the Paint-tab Photo tips group is gone; mixed-case copy"
    why_human: "Live UAT row. The five SliderStepper rows and the group removal are pinned by tests; the visual layout is the artist's. SUMMARY row PENDING."
  - test: "UAT row 3 — bare R"
    expected: "cycles normal → photo reveal → auto color → photo spray → normal; modes exclusive; a manual colour pick leaves Photo spray; default stays normal colour"
    why_human: "Live UAT row. The cycle and exclusivity matrix are unit-tested (aquarelleAutoColor.test.ts 36 pass); the in-app key-press feel is the artist's. SUMMARY row PENDING."
  - test: "UAT row 4 — Rotation jitter (default 100 %)"
    expected: "each tip's dab angle is rotated a random full-circle orientation — (u − 0.5)·2π·rotationJitter; 0 = off"
    why_human: "Live UAT row. The formula and presence-gated draws are pinned by enginePhotoTips.test.ts and the probe jitter row; the visual scatter is the artist's. SUMMARY row PENDING."
  - test: "UAT row 5 — Opacity jitter (default 100 %)"
    expected: "each tip's deposit opacity varies 1 − opacityJitter·u (0..100 %); 0 = off"
    why_human: "Live UAT row. The per-tip bodyAlpha law is unit-tested and probe-pinned; the visual look is the artist's. SUMMARY row PENDING."
  - test: "UAT row 6 — Photo Reference only (no painted placement)"
    expected: "the Photo spray tab is enabled and the stroke scatters photo-coloured dabs of the reference"
    why_human: "Live UAT row. The availability echo (resolvePhotoReferencePlacementAt !== null) is pinned in source/tests; the live experience is the artist's. SUMMARY row PENDING."
  - test: "UAT row 7 — Photo spray ON, no texture chip"
    expected: "the projected dabs scatter the Oil Large dab image (wc/default-oil-large, listed in Built-in tips); an explicitly picked chip still wins"
    why_human: "Live UAT row. The default dab image resolution matrix is unit-tested (brushBridge.test.ts 45 pass) and the probe ships the mask; the visual dab look is the artist's. SUMMARY row PENDING."
  - test: "UAT row 8 — Non-Medium response or no photo"
    expected: "the Photo spray tab is disabled / inert — no silent single-colour strokes"
    why_human: "Live UAT row. The tab disabled logic and the record/press gates are pinned; the in-app grey-out is the artist's. SUMMARY row PENDING."
---

# Quick 261229-m9x Verification Report

**Phase Goal:** Photo spray follow-up (UAT-approved 261229-fu7) — 1) MODE REWORK + RENAME: "Photo tips" → "Photo spray" label, "Tips" → "Dabs" slider; Photo spray as the THIRD tab of the Auto-color dropdown (Auto color | Photo reveal | Photo spray); Paint-tab Photo tips group removed; sliders (Dabs 2..8, Spread, Size jitter, Rotation jitter, Opacity jitter) in the Photo spray tab; bare R cycles normal → photo reveal → auto color → photo spray → normal; modes exclusive (reveal stays non-destructive for stored Auto-color; spray session-only); default normal colour; Photo spray only on the 8 Medium surface responses with a photo available. 2) ROTATION + OPACITY JITTER on the photoTips bag: optional rotationJitter/opacityJitter (0..1, UI 0..100 %, defaults 100 % = 1, absent = 0); rotation = (u − 0.5)·2π·rotationJitter, opacity = 1 − opacityJitter·u; extra seeded rng per tip ONLY when the field is present (bags without the fields keep the fu7 draw order exactly); wired through payload/codec/AQTL/Roto schema/carriers/app state. 3) REFERENCE PHOTO AVAILABILITY: placement OR frame-resolved Photo Reference (resolvePhotoReferencePlacementAt !== null); echoed in aquarellePhotoTipsAvailable, snapshot gate, press seam, live config; NOT the background photo. 4) DAB IMAGE 1_LARGE: SPECS/v2.2.1/1_LARGE_800x800_tip.png bundled as an internal Built-in tip mask (512×512, 262144 bytes, manifest wc/default-oil-large "Oil Large"); when a Photo-spray stroke has textureId null its dabs use this mask; an explicitly selected chip wins. 5) PROBE + DOCS: photo-tips probe updated (jitter row / deliberate re-baseline; neutral path + every other baseline byte-identical); skill docs photo-tips.md + solid-bristle SKILL.md + auto-color SKILL.md.
**Verified:** 2026-12-29T16:04:44Z
**Status:** human_needed
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | Modes + exclusivity: `aquarellePhotoSprayEnabled` session-only (never persisted); `AquarelleColorMode = 'photo' \| 'spray' \| 'auto' \| 'normal'`, precedence reveal > spray > auto; entering spray clears reveal via the setter and turns Auto-color OFF + persists when it was ON (before the compare-then-write early return); entering reveal clears spray ONLY and never writes stored Auto-color; Auto-color ON clears reveal + spray; manual pick clears reveal + spray + auto; bare R cycles normal → photo reveal → auto color → photo spray → normal; default normal. | ✓ VERIFIED | `aquarelleAutoColor.ts`: spray signal + setter 108-120 (clears reveal 112, auto OFF + persist 113-116, compare-then-write 118-119); reveal setter 92-96 (clears spray only); auto setter 72-73 (ON clears reveal + spray); `AquarelleColorMode` 129, `aquarelleColorMode` 131-135 (photo > spray > auto); `cycleAquarelleColorMode` 146-162 (photo→auto+persist, auto→spray (setter persists auto-OFF), spray→off, default→reveal); `deactivateAquarelleAutoColorForManualPick` 239-245 (clears reveal + spray before the auto early return); `persistAquarelleAutoColor` 274-285 writes exactly the 5 prefs (enabled, gridPx, source, resamplePx, photoRevealOpacity — no spray key; `grep spray app/src/lib/paintPreferences.ts` empty). R shortcut wired `PhysicsPaintStudio.tsx` 2886-2889. `aquarelleAutoColor.test.ts` 36 pass (verifier-run). |
| 2 | Three-tab dropdown + labels: tablist Auto color \| Photo reveal \| Photo spray; selecting Photo spray arms the mode; tab native-disabled unless tool ≠ lift, tip is one of the 8 surface responses, `aquarellePhotoTipsAvailable`; five SliderStepper rows — Dabs (2..8, integer), Spread / Size jitter / Rotation jitter / Opacity jitter (0..100 %, defaults 100 %, value / 100) — all disabled when `disabled \|\| sprayTabDisabled`, onChange partials with no persist; trigger carries `is-photo-spray` (after the `is-photo-reveal` rules) + spray title; Paint-tab Photo tips group, `isPhotoTipsGroupVisible` and the `photoTipsPhotoAvailable` prop thread deleted; mixed-case copy. | ✓ VERIFIED | `PhysicsPaintAutoColorButton.tsx`: 3 role=tab buttons 187-219 ("Auto color", "Photo reveal", "Photo spray"); `sprayTabDisabled` 120-125 (`disabled \|\| !sprayAvailable \|\| activeTool === 'lift' \|\| selectedTipId === null \|\| !isSurfaceBristleResponseId(selectedTipId)`); tab onClick `setAquarellePhotoSprayEnabled(true)` 216; spray panel 252-313 with the five rows 258-312 (ariaLabels "Photo spray dabs/spread/size jitter/rotation jitter/opacity jitter", `setAquarellePhotoTips({ ... })` partials, no persist); trigger class `is-photo-spray` 161, title 169; trigger click = menu toggle only 153-155. `physicsPaintStudio.css` 1674-1682 (`#a78bfa`, hover `#c084fc`) placed after `is-photo-reveal` 1663-1669. Paint-tab group gone: `grep isPhotoTipsGroupVisible\|aquarelle-photo-tips-toggle` in source = empty; `AquarelleGlobalsPanel.tsx`/`aquarelleParamVisibility.ts` carry no "Photo tips"; `photoTipsPhotoAvailable` exists only as the Studio memo-local 8490-8495 (no prop crosses RightPanel / WatercolorModuleSection / DetachedTabModal / GlobalsPanel — pinned in `PhysicsPaintStudio.test.ts` 10803-10819). `PhysicsPaintAutoColorButton.test.ts` 34 pass (verifier-run). |
| 3 | Jitter fields end-to-end: `AquarellePhotoTips` optional `rotationJitter` + `opacityJitter` (0..1); `copyPhotoTips` keeps absent keys absent (3-field bag stays 3 fields); codec / Roto schema / AQTL v18 validate fail-closed (undefined ok, else finite 0..1; AQTL refuses unknown flag bits); bridge normalises + clamps, a non-finite optional drops the whole bag; Engine draws the extra rng ONLY when the field is present, fixed order rotation then opacity after the fu7 three draws (3-field bag byte-identical); rotation adds `(u − 0.5)·2π·rotationJitter` to tip.angle; opacity multiplies the deposit opacity by `1 − opacityJitter·u` via `tip.bodyAlpha` at bristleInk + the `uCoverTarget` uniform; every per-tip call reads `tip.angle`; present 0 still draws. | ✓ VERIFIED | `toStudioStroke.ts` 116-131 (interface + doc), 145 (`PHOTO_SPRAY_DEFAULT_TEXTURE_ID = 'wc/default-oil-large'`), 152-158 (`copyPhotoTips` conditional spreads). `codec.ts` `isValidPhotoTips` 159-167 (optional loop, absent ok, else finite 0..1). `brushBridge.ts` `normalizePhotoTips` 169-200 (defined-only checks, non-finite → whole bag dropped, conditional spreads); `Brush.photoTips` optionals `brushes.ts` 216-217. `Engine.ts` 5586-5602: fu7 three draws 5594-5596 (`a`, `m`, `tr`), then `rotU = photoTips.rotationJitter !== undefined ? this.rng() : 0` 5597 and `opU = photoTips.opacityJitter !== undefined ? this.rng() : 0` 5598, `tipAngle = angle + (rotU - 0.5) * Math.PI * 2 * (photoTips.rotationJitter ?? 0)` 5599, `tipBodyAlpha = bristleBodyAlpha * (1 - (photoTips.opacityJitter ?? 0) * opU)` 5600; per-tip loop reads `tip.angle` throughout 5625-5760; `bristleInk(..., tip.angle, tip.bodyAlpha, ...)` 5656; `gl.uniform1f(p.u.uCoverTarget!, tip.bodyAlpha)` 5710. Verifier-run tests: `photoTips.test.ts` 70 pass; `enginePhotoTips.test.ts` 43 pass (presence-gated call counts 4×count vs 5×count, zero-still-draws, digest inequality, angle/opacity laws); `brushBridge.test.ts` 45 pass. |
| 4 | Reference-photo availability: `aquarellePhotoTipsAvailable` echoes true when the frame has a painted photo placement (`listPhotoObjectRows(currentFrame).length > 0`) OR a frame-resolved Photo Reference (`resolvePhotoReferencePlacementAt(layerId, currentFrame, projectCanvasWidth) !== null`); `projectCanvasWidth` joins the rightPanel memo deps; sampler reads the hidden reference (`includeHiddenReference`); placement + reference only — not the background photo. | ✓ VERIFIED | `PhysicsPaintStudio.tsx` 8490-8496: `photoTipsPhotoAvailable = listPhotoObjectRows(currentFrame).length > 0 \|\| (launchContext?.layerId !== undefined && resolvePhotoReferencePlacementAt(launchContext.layerId, currentFrame, projectCanvasWidth) !== null)` with guarded compare-then-write into `aquarellePhotoTipsAvailable`; `projectCanvasWidth` is the last item of the rightPanel memo dep array 8475. `aquarelleRecordState.ts` 439 (`aquarellePhotoTipsAvailable = signal(false)`). `includeHiddenReference: true` at `PhysicsPaintStudio.tsx` 2960 (pick source). `resolvePhotoReferencePlacementAt` defined `aquarellePhotoSource.ts` 73. `aquarelleRecordState.photoTipsRecord.test.ts` 18 pass (verifier-run; availability-false drops the bag, gate matrix, eight responses, lift/non-surface refusals). |
| 5 | Dab image 1_LARGE: `app/src/assets/brush-tips/oil-large.mask` exactly 262144 bytes; manifest appends LAST `{ id: 'wc/default-oil-large', name: 'Oil Large', file: 'oil-large.mask' }`; `builtinBrushTips` lists it as Built-in; a Photo spray stroke (bag present, surface response) with no texture chip (`textureId` null or empty) resolves `PHOTO_SPRAY_DEFAULT_TEXTURE_ID` via `resolveMask` as the dab image; explicit chip wins; bag-absent never attaches; unregistered mask falls back to the procedural tip. | ✓ VERIFIED | `ls -la` oil-large.mask = 262144 bytes; `manifest.json` 565-569 entry is the last array item (`tail` confirms); `builtinBrushTips.ts` loads every `manifest.tips` entry via `registerMask` (106-110, 159-202) — the entry is listed at boot; `brushBridge.ts` 255-274: `sprayDefaultMask = photoTips !== undefined && photoSurface && (textureId === null \|\| textureId === '') ? resolveMask(PHOTO_SPRAY_DEFAULT_TEXTURE_ID) : null`; `mask = resolved?.mask ?? sprayDefaultMask ?? null` (explicit chip first); `textureId` falls back to the default id only when the default supplied the bytes; `...buildBrush({ ...base, tip: mask ?? base.tip })` (unregistered → base.tip procedural). `brushBridge.test.ts` 45 pass (verifier-run). `SPECS/v2.2.1/1_LARGE_800x800_tip.png` + `scripts/gen-bristle-solid-mask.mjs` exist. |
| 6 | Mode driver + carriers + AQTL v18: snapshot gate and layer live config become `aquarelleColorMode() === 'spray' && aquarellePhotoTipsAvailable` writing the five-field bag fresh; press seam gates on `aquarelleColorMode() !== 'spray' \|\| !aquarellePhotoTipsAvailable.peek() \|\| aquarelleActiveTool.peek() === 'lift'`; recordState restore/getRecorded, aquarelleStrokeSelection, Roto duplicate, Play Script controller copy via `copyPhotoTips`; Roto schema refuses invalid optionals at both boundaries; AQTL v18 flags byte (bit0 rotation, bit1 opacity, unknown bits refused) after sizeJitter, optional f64s then colour table; reads 3..18; v17 decodes with fields absent and re-encodes as v18. | ✓ VERIFIED | `aquarelleRecordState.ts` 2017-2029 (snapshot gate + five-field bag; `setAquarellePhotoTips` 448-480 five-field compare-then-write, defaults 423-429 = 5 / 0.5 / 0.4 / 1 / 1); `AquarelleCanvasLayer.tsx` 475-482 (live config gate + five fields); `PhysicsPaintStudio.tsx` 3201-3212 (press seam gate exactly as specified). Carriers: `recordState.ts` 3553 + 3857, `aquarelleStrokeSelection.ts` 1201, `physicsPaintRotoDuplicateScript.ts` 197, `physicsPaintRotoPlayScriptController.ts` 4676 all call `copyPhotoTips`. Roto schema: `isValidPhotoTips` 1014-1030 (optional 0..1 finite loop), used at both boundaries 652 and 812; test suite 64 pass (verifier-run). AQTL: `SCRIPT_TIMELINE_BINARY_VERSION = 18` 245; `READ_VERSIONS` `{3..18}` 273; writer 1175-1216 (range validation, `flags = (rot?1:0) \| (op?2:0)` after sizeJitter, optional f64s, then colour count/table); reader 1714-1776 (v17 path absent, v18 flags byte, `(flags & ~3) !== 0` refused, optional range checks, `photoTips` rebuilt with conditional spreads); version pins 18 across `scriptTimelineCodec.test.ts` 488, `.photo.test.ts` 137-138, `.colorStops.test.ts` 89, `.photoTips.test.ts` 113. `scriptTimelineCodec.photoTips.test.ts` 15 pass (verifier-run; v17 decode + upgrade test present). |
| 7 | Probe + docs + SUMMARY: run.mjs reads `wc/default-oil-large` (existing `readBundledTipMask`) and passes `sprayMaskId`/`sprayMaskB64` on the photo-tips query; probe registers via `registerSprayDefaultProbeMask` and the scene throws when `resolveMask(PHOTO_SPRAY_DEFAULT_TEXTURE_ID) === null`; a jitter row asserts deterministic equalities only (no wall-clock threshold); thresholds re-derived (2380 / 13580); `baselines/photo-tips.json` recorded from run.mjs only; the neutral 3-field bag and every other baseline stay byte-identical; photo-tips.md rewritten for Photo spray + both SKILL.md updated; SUMMARY records measured values + PENDING UAT rows. | ✓ VERIFIED | `run.mjs` 782 `readBundledTipMask`, 1110 `readBundledTipMask('wc/default-oil-large')` for scenario photo-tips, 1140 `sprayMaskId=`/`sprayMaskB64=` on the query. `probe.ts` `readSprayDefaultMask` 12375, `registerSprayDefaultProbeMask` 12405 called 12836, scene guard throw 17816-17818; jitter row 18131+ ("Deterministic equalities ONLY (no wall-clock bar)") 7 arms; thresholds `leftColourMin: 2380`, `rightColourMin: 13580` 17892-17893 (echoed in the capture `thresholds` object); harness `PHOTO_TIPS_ROWS = ['colourPosition','replayDigest','liveVsReplay','perf','jitter']` 4943, jitter pins 5049+, thresholds 4985-4986; harness 267 pass (verifier-run). Verifier-run `run.mjs --gate photo-tips --scenario photo-tips` + `compare.mjs photo-tips` → `RESULT: PASS — all 12 fields equal`; fresh capture jitter row: all 11 booleans true, 7 arms, dabs 109 each, sourceCalls === tipColorsLength === 545 each, digests base 7ea5362d / rotation d2c2f1d3 / opacity 3bda6afa / both 45ccee5e (run1=run2) / zeros cb954d82 — matches the SUMMARY exactly. `neutral-identity` run + compare → PASS all 12 fields equal. Baselines scope: `git log --name-only b627f7054..HEAD -- .../baselines` lists ONLY `photo-tips.json`. Docs: `references/photo-tips.md` (20614 bytes; "Photo spray" ×13; rotationJitter/opacityJitter/wc/default-oil-large present), `efx-paint-solid-bristle/SKILL.md` (×2) and `efx-paint-auto-color/SKILL.md` (×9) updated. SUMMARY carries measured values + 8 PENDING UAT rows. |

**Score:** 7/7 truths verified (0 present, behavior-unverified)

### Required Artifacts

| Artifact | Expected | Status | Details |
| -------- | -------- | ------ | ------- |
| `packages/efx-watercolor/src/payload/toStudioStroke.ts` | optional jitter fields, `copyPhotoTips`, `PHOTO_SPRAY_DEFAULT_TEXTURE_ID`, conditional copies | ✓ VERIFIED | Interface 116-131; `copyPhotoTips` 152-158; `PHOTO_SPRAY_DEFAULT_TEXTURE_ID` 145; payload/stroke fields 260/380; conditional fresh copy 428 |
| `packages/efx-watercolor/src/payload/codec.ts` | fail-closed optional validation + absent-preserving clones | ✓ VERIFIED | `isValidPhotoTips` optional loop 159-167; 70 payload tests pass |
| `packages/efx-watercolor/src/playground/brushBridge.ts` | `normalizePhotoTips` optional handling; default dab image via `resolveStrokeBrush` | ✓ VERIFIED | 169-200; 255-274; 296-298; `buildBrushForStroke` normalises at 347; 45 tests pass |
| `packages/efx-watercolor/src/playground/Engine.ts` | presence-gated rotation-then-opacity draws; `tip.angle` / `tip.bodyAlpha` per-tip | ✓ VERIFIED | 5586-5601; per-tip loop 5612-5760 reads `tip.angle` / `tip.bodyAlpha`; 43 tests pass |
| `app/src/components/physic-paint/view/aquarelleAutoColor.ts` | spray signal + 4-mode authority + cycle + exclusivity | ✓ VERIFIED | 108-162; 239-245; persist 274-285 (5 keys only); 36 tests pass |
| `app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.tsx` | 3-tab dropdown, spray panel (5 rows), disabled logic, trigger cue | ✓ VERIFIED | 120-125, 161, 187-219, 252-313; 34 tests pass |
| `app/src/components/physic-paint/view/aquarelleRecordState.ts` | five-field `aquarellePhotoTips`, compare-then-write setter, spray-gated snapshot, carriers | ✓ VERIFIED | 415-480; snapshot gate 2017-2029; restore 3553 / getRecorded 3857; 18 tests pass |
| `app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx` | live config five-field bag on the spray mode | ✓ VERIFIED | 475-482 (`aquarelleColorMode() === 'spray' && aquarellePhotoTipsAvailable.value`) |
| `app/src/components/physic-paint/PhysicsPaintStudio.tsx` | availability echo (projectCanvasWidth memo dep), press seam spray gate, R cycle | ✓ VERIFIED | 8475 (dep), 8490-8496 (echo), 3201-3212 (press seam), 2886-2889 (R) |
| `app/src/components/physic-paint/performance/scriptTimelineCodec.ts` | AQTL v18 flags byte + optional f64s + reads 3..18 | ✓ VERIFIED | 245, 273, 1175-1216, 1714-1776; 15 photoTips codec tests pass |
| `app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.ts` | optional-field 0..1 finite guards at both boundaries | ✓ VERIFIED | 1014-1030 validators; used 652 and 812; 64 tests pass |
| `app/src/assets/brush-tips/oil-large.mask` | 262144 bytes, 512×512 Built-in mask | ✓ VERIFIED | `ls -la` = 262144 bytes |
| `app/src/assets/brush-tips/manifest.json` | `wc/default-oil-large` "Oil Large" appended LAST | ✓ VERIFIED | 565-569, last entry in the `tips` array |
| `packages/efx-watercolor/probe/medium-engine/probe.ts` | spray default mask registration + guard + jitter row + re-derived thresholds | ✓ VERIFIED | 12375-12410, 12836, 17816, 17892-17893, 18131+ |
| `packages/efx-watercolor/probe/medium-engine/run.mjs` | reads manifest mask via `readBundledTipMask`, passes query params | ✓ VERIFIED | 782, 1110, 1140 |
| `packages/efx-watercolor/probe/medium-engine/baselines/photo-tips.json` | re-recorded from run.mjs only; 5 rows incl. jitter | ✓ VERIFIED | `pass: true`, rows `colourPosition / replayDigest / liveVsReplay / perf / jitter`, jitter pass true; fresh verifier run matches all 12 fields |
| `.claude/skills/efx-paint-solid-bristle/references/photo-tips.md` | rewritten for Photo spray | ✓ VERIFIED | 20614 bytes; mode law, exclusivity, three-tab, jitter fields sections |
| `.planning/quick/261229-m9x-.../261229-m9x-SUMMARY.md` | measured values + PENDING UAT rows | ✓ VERIFIED | exists; 8 PENDING UAT rows; thresholds + digests recorded |

### Key Link Verification

| From | To | Via | Status | Details |
| ---- | -- | --- | ------ | ------- |
| `aquarelleAutoColor.ts` | `PhysicsPaintAutoColorButton.tsx` | `aquarellePhotoSprayEnabled` / `setAquarellePhotoSprayEnabled` / `aquarelleColorMode` drive the third tab, cue and `reveal ? revealPanel : sprayMode ? sprayPanel : autoPanel` | WIRED | Imports 65-76; `sprayMode = !reveal && spray` 119; panel branches 221-375 |
| `aquarelleAutoColor.ts` | `aquarelleRecordState.ts` | `aquarelleColorMode() === 'spray'` gates the snapshot bag; live config + press seam read the same function | WIRED | recordState 2021; CanvasLayer 475; Studio 3203 |
| `PhysicsPaintStudio.tsx` | `aquarelleRecordState.ts` | rightPanel memo echo writes `aquarellePhotoTipsAvailable = painted placement OR resolvePhotoReferencePlacementAt(...) !== null`; `projectCanvasWidth` memo dep | WIRED | 8475, 8490-8496 |
| `toStudioStroke.ts` | `brushBridge.ts` | `PHOTO_SPRAY_DEFAULT_TEXTURE_ID` + `resolveMask(...)` attach oil-large when bag present + surface response + no chip; `copyPhotoTips` preserves absent keys | WIRED | toStudioStroke 145-158; brushBridge 255-274, 296-298 |
| `brushBridge.ts` | `Engine.ts` | `Brush.photoTips` optional fields → presence-gated rng draws (rotation then opacity) → `tip.angle` / `tip.bodyAlpha` feed every per-tip call | WIRED | brushBridge 296-298; Engine 5597-5601, 5612-5760 |
| `scriptTimelineCodec.ts` | `physicsPaintRotoScriptSchema.ts` | same optional-field 0..1 finite validation at both boundaries; AQTL v18 flags byte before optional f64s + colour table; reads 3..18 | WIRED | codec 245/273/1175-1216/1714-1776; schema 652/812/1014-1030 |
| `probe.ts` | `baselines/photo-tips.json` | jitter row + spray default mask registration recorded from `run.mjs --gate photo-tips --scenario photo-tips`, checked by `compare.mjs photo-tips` + `harness.test.ts` | WIRED | Verifier-run run + compare PASS; harness 267 pass |

### Data-Flow Trace (Level 4)

N/A — no rendered dynamic-data list artifact in this feature. The UI is the Auto-color dropdown (three tabs, five SliderStepper rows bound to the `aquarellePhotoTips` signal and `aquarellePhotoTipsAvailable` / `aquarelleSelectedTipId` / aquarelleActiveTool gating), covered by `PhysicsPaintAutoColorButton.test.ts` (34 pass). The photo-pixel → per-tip pigment path is proven by the engine tests and the probe live-vs-replay + jitter arms.

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| photo-tips probe scenario rows + baseline match (jitter row, thresholds) | `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate photo-tips --scenario photo-tips` then `node .../compare.mjs photo-tips` | `RESULT: PASS — all 12 fields equal`; jitter row all booleans true, 7 arms, 545/545/109 counts, digests base 7ea5362d · rotation d2c2f1d3 · opacity 3bda6afa · both 45ccee5e · zeros cb954d82 | ✓ PASS |
| neutral-identity — neutral path unchanged | `run.mjs --gate neutral-identity` then `compare.mjs neutral-identity` | `RESULT: PASS — all 12 fields equal` | ✓ PASS |
| baselines dir only gained photo-tips.json | `git log --name-only b627f7054..HEAD -- packages/efx-watercolor/probe/medium-engine/baselines` | only `photo-tips.json` | ✓ PASS |
| payload photoTips codec / copy / optional-field matrix | `pnpm --dir packages/efx-watercolor exec vitest run src/payload/photoTips.test.ts` | 70 passed | ✓ PASS |
| engine presence-gated jitter draws + angle/opacity laws | `pnpm --dir packages/efx-watercolor exec vitest run src/playground/enginePhotoTips.test.ts` | 43 passed | ✓ PASS |
| bridge default dab image matrix + normalise optionals | `pnpm --dir packages/efx-watercolor exec vitest run src/playground/brushBridge.test.ts` | 45 passed | ✓ PASS |
| colour mode exclusivity + 4-mode R cycle | `pnpm --dir app exec vitest run src/components/physic-paint/view/aquarelleAutoColor.test.ts` | 36 passed | ✓ PASS |
| 3-tab dropdown + 5-row panel + disabled gating + cue | `pnpm --dir app exec vitest run src/components/physic-paint/view/PhysicsPaintAutoColorButton.test.ts` | 34 passed | ✓ PASS |
| five-field state + snapshot gate + carriers | `pnpm --dir app exec vitest run src/components/physic-paint/view/aquarelleRecordState.photoTipsRecord.test.ts` | 18 passed | ✓ PASS |
| AQTL v18 flags byte / offsets / v17 decode / upgrade | `pnpm --dir app exec vitest run src/components/physic-paint/performance/scriptTimelineCodec.photoTips.test.ts` | 15 passed | ✓ PASS |
| Roto schema optional-field guards both boundaries | `pnpm --dir app exec vitest run src/components/physic-paint/roto/physicsPaintRotoScriptSchema.test.ts` | 64 passed | ✓ PASS |
| probe harness pins (rows, thresholds, mask transport) | `pnpm --dir packages/efx-watercolor exec vitest run probe/medium-engine/harness.test.ts` | 267 passed | ✓ PASS |

Not re-run by the verifier: full package vitest suite and full app vitest suite (targeted files + the SUMMARY's recorded full gate run cover the touched code; the verifier's probe re-runs cover the probe evidence).

### Probe Execution

| Probe | Command | Result | Status |
| ----- | ------- | ------ | ------ |
| `photo-tips` scenario (jitter row) | `run.mjs --gate photo-tips --scenario photo-tips` + `compare.mjs photo-tips` | PASS — all 12 fields equal; rows colourPosition / replayDigest / liveVsReplay / perf / jitter all pass | PASS |
| neutral-identity | `run.mjs --gate neutral-identity` + `compare.mjs neutral-identity` | PASS — all 12 fields equal | PASS |
| blender | not re-run by verifier (SUMMARY records run + compare green; baseline file unchanged per git) | SKIP (not run) | ? SKIP (not run) |
| watercolor-50 | not re-run by verifier (SUMMARY records run + compare green; baseline file unchanged per git) | SKIP (not run) | ? SKIP (not run) |

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ----------- | ----------- | ------ | -------- |
| m9x-01 | Task 2 A | mode signals + 4-mode R cycle + exclusivity + manual pick | ✓ SATISFIED | aquarelleAutoColor.ts 50-162, 239-245; Studio 2886-2889; 36 tests |
| m9x-02 | Task 2 B/C/F | 3-tab dropdown + Photo spray panel + Paint-tab group removal + CSS cue | ✓ SATISFIED | PhysicsPaintAutoColorButton.tsx 120-125/161/187-219/252-313; css 1674-1682; greps empty for the removed thread; 34 tests |
| m9x-03 | Task 1 A-E/G | rotationJitter/opacityJitter payload/codec/bridge/engine presence-gated | ✓ SATISFIED | toStudioStroke 116-158; codec 159-167; brushBridge 169-200; Engine 5586-5601; 70 + 43 + 45 tests |
| m9x-04 | Task 2 D/E/G; Task 3 A-E | app state + snapshot/live config/press seam; carriers + Roto schema + AQTL v18 | ✓ SATISFIED | recordState 415-480/2017-2029/3553/3857; CanvasLayer 475-482; Studio 3201-3212; schema 652/812/1014-1030; codec 245/273/1175-1216/1714-1776; 18 + 64 + 15 tests |
| m9x-05 | Task 2 G | reference-photo availability (echo + memo dep + shared gate) | ✓ SATISFIED | Studio 8475, 8490-8496; recordState 439; 18 tests |
| m9x-06 | Task 2 H; Task 1 D | 1_LARGE mask asset + manifest + builtinBrushTips + bridge default dab image | ✓ SATISFIED | oil-large.mask 262144 B; manifest last entry 565-569; builtinBrushTips manifest-driven; brushBridge 255-274; 45 tests |
| m9x-07 | Task 3 F-I | probe mask registration + jitter row + baseline + harness pins | ✓ SATISFIED | probe.ts 12375-12410/12836/17816/17892-17893/18131+; run.mjs 1110/1140; fresh run+compare PASS; harness 267 pass |
| m9x-08 | Task 3 J/K | skill docs + SUMMARY + gate set | ✓ SATISFIED | 3 doc files updated; SUMMARY with measured values + 8 PENDING rows |

### Test Quality Audit

| Test File | Linked Req | Active | Skipped | Circular | Assertion Level | Verdict |
|-----------|-----------|--------|---------|----------|-----------------|---------|
| `packages/efx-watercolor/src/payload/photoTips.test.ts` | m9x-03 | 70 | 0 | No | Value | PASS |
| `packages/efx-watercolor/src/playground/enginePhotoTips.test.ts` | m9x-03 | 43 | 0 | No | Behavioral (rng-call counts, digest inequality, angle/opacity laws, source pins) | PASS |
| `packages/efx-watercolor/src/playground/brushBridge.test.ts` | m9x-06 | 45 | 0 | No | Value/Behavioral (default dab-image matrix) | PASS |
| `app/src/components/physic-paint/view/aquarelleAutoColor.test.ts` | m9x-01 | 36 | 0 | No | Behavioral (cycle + exclusivity matrix) | PASS |
| `app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.test.ts` | m9x-02 | 34 | 0 | No | Behavioral (render + disabled states + click) | PASS |
| `app/src/components/physic-paint/view/aquarelleRecordState.photoTipsRecord.test.ts` | m9x-04/05 | 18 | 0 | No | Value (gate matrix + carriers) | PASS |
| `app/src/components/physic-paint/performance/scriptTimelineCodec.photoTips.test.ts` | m9x-04 | 15 | 0 | No | Value (offsets / flags / refusals / v17 decode) | PASS |
| `app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.test.ts` | m9x-04 | 64 | 0 | No | Value (both boundaries) | PASS |
| `packages/efx-watercolor/probe/medium-engine/harness.test.ts` | m9x-07 | 267 | 0 | No | Behavioral (baseline pins, thresholds, mask transport) | PASS |

**Disabled tests on requirements:** 0.
**Circular patterns detected:** 0 — expected values come from the recorded probe capture (run.mjs) and independently derived colour sums, not from the system under test.
**Insufficient assertions:** 0.

### Decision Coverage

No CONTEXT.md in the task directory (quick task; the plan carries the settled law). The plan's ruling set (locked exclusivity, presence-gated draws, AQTL v18 flags byte, oil-large default dab image, reference availability, probe re-derivation) is implemented as written; the single deviation (spray hover cue `#c084fc` instead of the retired-purple `#c4b5fd` to satisfy pre-existing absence pins) is documented in the SUMMARY and cosmetically equivalent.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| — | — | No `TBD` / `FIXME` / `XXX` debt markers in any changed file | — | — |
| — | — | No stub / placeholder / hollow-prop code found in the changed files | — | — |

### Human Verification Required

1. **UAT row 1 — open the Auto-color dropdown**
   - Expected: three tabs Auto color | Photo reveal | Photo spray; selecting Photo spray activates the mode; the trigger click still only opens/closes the menu; the trigger shows the violet Photo spray cue
   - Why human: live UAT row (artist sign-off in the running app). SUMMARY row PENDING.
2. **UAT row 2 — Photo spray panel**
   - Expected: sliders Dabs (2..8), Spread (0..100 %), Size jitter (0..100 %), Rotation jitter (0..100 %), Opacity jitter (0..100 %) live in the Photo spray tab; the Paint-tab Photo tips group is gone; mixed-case copy
   - Why human: live UAT row. SUMMARY row PENDING.
3. **UAT row 3 — bare R**
   - Expected: cycles normal → photo reveal → auto color → photo spray → normal; modes exclusive; a manual colour pick leaves Photo spray; default stays normal colour
   - Why human: live UAT row. SUMMARY row PENDING.
4. **UAT row 4 — Rotation jitter (default 100 %)**
   - Expected: each tip's dab angle is rotated a random full-circle orientation — (u − 0.5)·2π·rotationJitter; 0 = off
   - Why human: live UAT row. SUMMARY row PENDING.
5. **UAT row 5 — Opacity jitter (default 100 %)**
   - Expected: each tip's deposit opacity varies 1 − opacityJitter·u (0..100 %); 0 = off
   - Why human: live UAT row. SUMMARY row PENDING.
6. **UAT row 6 — Photo Reference only (no painted placement)**
   - Expected: the Photo spray tab is enabled and the stroke scatters photo-coloured dabs of the reference
   - Why human: live UAT row. SUMMARY row PENDING.
7. **UAT row 7 — Photo spray ON, no texture chip**
   - Expected: the projected dabs scatter the Oil Large dab image (wc/default-oil-large, listed in Built-in tips); an explicitly picked chip still wins
   - Why human: live UAT row. SUMMARY row PENDING.
8. **UAT row 8 — Non-Medium response or no photo**
   - Expected: the Photo spray tab is disabled / inert — no silent single-colour strokes
   - Why human: live UAT row. SUMMARY row PENDING.

### Gaps Summary

No gaps. All 7 must-haves, the 18 listed artifacts, 7 key links and 8 requirements (m9x-01..m9x-08) are VERIFIED against the codebase; the probe photo-tips scenario and the neutral-identity compare pass from a fresh verifier run; the only baseline change is `photo-tips.json`. Status is `human_needed` because the 8 acceptance rows are live UAT (artist sign-off), pending by design — pending live UAT is not counted as a gap.

---

_Verified: 2026-12-29T16:04:44Z_
_Verifier: Claude (gsd-verifier)_
