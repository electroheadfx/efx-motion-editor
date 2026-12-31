---
phase: 261230-suy-read-specs-v2-2-1-gsd-quick-prompt-22-pe
verified: 2026-12-31T11:08:30Z
status: human_needed
score: 4/4 must-haves verified
behavior_unverified: 0
overrides_applied: 0
human_verification:
  - test: "Photo reveal ON, Pen 1B, reveal stroke over the photo"
    expected: "the photo pixels are revealed through the pen's tip; light press faint, firm press full, repeated passes accumulate; Opacity / Edge blur behave as on the Medium rows"
    why_human: "Live visual look of the revealed photo through the Pen 1B tip in the running app (spec acceptance row 1 — live UAT is the authority)"
  - test: "Photo reveal ON, Pen 1B, no photo on the key"
    expected: "nothing paints"
    why_human: "Live check that no paint appears without a bound photo base (spec acceptance row 2)"
  - test: "Photo reveal ON, Dab brush ON (e.g. Solid Bristle), reveal stroke"
    expected: "the reveal stroke scatters: each tip reveals the photo at its landing position; undo/redo, leave-reopen and Play Script bake replay identically"
    why_human: "Live scatter look and replay identity through undo/redo and Play Script in the running app (spec acceptance row 3)"
  - test: "Photo reveal ON, Dab brush OFF, reveal stroke"
    expected: "single tip (unchanged)"
    why_human: "Live regression check of the single-tip path (spec acceptance row 4)"
  - test: "Photo reveal ON, Dab brush ON, Watercolor response"
    expected: "scatter reveal (fluid reveal law unchanged)"
    why_human: "Live regression check of the watercolor reveal scatter (spec acceptance row 5)"
  - test: "Photo spray ON, Pen 1B (photo placement on the key)"
    expected: "the spray paints photo-coloured pen tips; the spray panel is enabled on Pen 1B; Cmd + press on the pen spray = plain single-tip print"
    why_human: "Live spray tip colours and the Cmd-print gesture in the running app (spec acceptance row 6)"
  - test: "Solid color, Dab brush ON, Pen 1B"
    expected: "the Paint-tab Dab brush group shows on Pen 1B and the pen scatters normal-colour pen dabs (per-response memory)"
    why_human: "Live panel visibility and dab scatter look (spec acceptance row 7)"
  - test: "Photo spray mode ON vs Photo reveal mode ON"
    expected: "spray: the Dab brush group stays locked with its title; reveal: the group is interactive (Quick 21 lock removed for reveal only)"
    why_human: "Live disabled state, hover title and interactivity in the running app (spec acceptance row 8)"
  - test: "Photo reveal ON + Dab brush ON + Pen 1B"
    expected: "scatter reveal with the pen tip (both features together)"
    why_human: "Live combined behaviour (spec acceptance row 9)"
  - test: "Photo reveal ON + Dab brush ON, then toggle Dab OFF and paint again"
    expected: "the next stroke is the single-tip print; the recorded strokes replay their own shape"
    why_human: "Live toggle behaviour and replay of mixed recorded strokes (spec acceptance row 10)"
  - test: "Existing records, existing baselines"
    expected: "unchanged — every existing baseline digest byte-identical; no payload/codec/AQTL change"
    why_human: "Live smoke check of existing records in the running app (spec acceptance row 11); the baseline digests and payload/codec/AQTL are verified programmatically (only baselines/photo-tips.json changed)"
---

# Quick 261230-suy: Pen 1B photo reveal / spray + dab & Dab brush in Photo reveal — Verification Report

**Phase Goal:** Read `SPECS/v2.2.1/GSD-QUICK-PROMPT-22-pen-1b-photo-reveal-spray-dab-and-dab-reveal.md` and implement it exactly. Scope (v2.2.1, engine + app, no payload/codec/AQTL change): (1) Pen 1B photo reveal — the photoPrint dab guard admits `isBristleResponse(this.brush)` beside the watercolor group, new neutral print gathers (4 additive shader exports from the extended `BRISTLE_GATHER`), `gatherProgram`'s non-surface branch returns `printGatherNeutralProgram`; (2) Pen 1B photo spray + dab — new `isBristleResponseId` (9 Medium bristle responses, root export), the photoTips attach gate becomes `isBristleResponse(base) || isWatercolorResponse(base)`, the three spray gates + `isDabBrushResponseId('brush')` read it; (3) Dab brush in Photo reveal — the stamp tip loop scatters when a bag is bound (new pointerdown-only `Stroke` flag `sprayCmdPrint`, never recorded; the tip colour source records the `{ photoTips, tipColors }` pair), the dab colour-mode arm gains `photo` at the record snapshot, the live bind and the press seam, and the `AquarelleGlobalsPanel` dab lock becomes spray-only. Tests + pins rewritten, probe rows (Pen 1B print, reveal+dab scatter), skill docs; every existing record and baseline byte-identical.
**Verified:** 2026-12-31T11:08:30Z
**Status:** human_needed
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | suy-01: the photoPrint dab guard admits the 9 Medium bristle responses + the 11 watercolor responses; `shaders.ts` adds ONLY additive neutral print exports (`BRISTLE_PRINT_GATHER_NEUTRAL` from the extended `BRISTLE_GATHER` + the 4 `*PrintNeutralFS` via the shipped helpers); `gatherProgram`'s non-surface branch returns `printGatherNeutralProgram(which)` for the 4 `which` when `dabPhotoPrint`; `printGatherNeutralProgram` is one lazy `gatherPrintNeutral` record; the layer path is covered; `SURFACE_BRISTLE_RESPONSE_IDS` stays 8; solidMarker count pins move to 13 / 10 / 4 | ✓ VERIFIED | `Engine.ts:5425` exact guard literal (`!isBristleResponse(this.brush) && brushGroupOf(this.brush) !== 'watercolor'`, `photoPrintBound()`); `shaders.ts:2279` `BRISTLE_PRINT_GATHER_NEUTRAL = \`${BRISTLE_GATHER}${BRISTLE_PRINT_UNIFORMS}\`` and `:4660-4663` the four `bristleDeposit/cover/coverLayer/markerPrintNeutralFS` via `photoPrintDeposit/photoPrintCover/photoPrintMarker` (diff +17 lines, existing exports untouched); `Engine.ts:970` `gatherPrintNeutral` field, `:6748-6755` lazy `printGatherNeutralProgram` (no offset/corner variants), `:6810` non-surface branch after the `isSurfaceBristleResponse` block and before `if (this.basePickupActive()) return this.baseGatherProgram(which, false);`; `bristleLayerInk` gathers through the same `gatherProgram`; `bristles.ts:551` `SURFACE_BRISTLE_RESPONSE_IDS` still the 8; `solidMarker.test.ts:802` `.toBe(13)`, `:1263` `.toBe(10)`, `:1264` `.toBe(4)`; `photoPrint.test.ts:381` PRINT_GUARD / `:387` NEUTRAL_PRINT_BRANCH / `:557-580` neutral-gather pins / `:695+` admission test; both files green (49 / 58 tests). |
| 2 | suy-02: new `isBristleResponseId(brushId) = isBristleResponse(presetFor(brushId))` exported at the package root; the photoTips attach gate is `isBristleResponse(base) \|\| isWatercolorResponse(base)` (sprayDefaultMask + solidPressureSize stay surface-only); the three spray gates read `isBristleResponseId` (record snapshot arm, `sprayEnabledForSelection`, `autoColorSprayDisabled`); `isDabBrushResponseId(..., 'brush')` reads it (watercolor unchanged); `isSurfaceBristleResponseId` stays 8; a source-pin describe in `aquarelleLayerContract.test.ts` covers the live gates | ✓ VERIFIED | `brushBridge.ts:343-344` exact body; `index.ts:79` root export; `brushBridge.ts:300` attach gate `...(photoTips !== undefined && (isBristleResponse(base) \|\| isWatercolorResponse(base)) ? { photoTips: copyPhotoTips(photoTips) } : {})`, `photoSurface = isSurfaceBristleResponse(base)` kept for `sprayDefaultMask`/`solidPressureSize`; `brushBridge.ts:366` `if (tool === 'brush') return isBristleResponseId(brushId)` (tool watercolor unchanged `:367`); spray gates `aquarelleRecordState.ts:2109` `isBristleResponseId(selection.brushId) &&`, `AquarelleCanvasLayer.tsx:515` `isBristleResponseId(selection.brushId);`, `PhysicsPaintAutoColorPanels.tsx:88` `!isBristleResponseId(aquarelleSelectedTipId.value)`; `aquarelleRecordState.ts:2079/2090` still `isSurfaceBristleResponseId`; `aquarelleLayerContract.test.ts:928-951` describe `quick 261230-suy live photo gates` (3 source pins); `brushBridge.test.ts:800+` new describe, `:682` attach-bag test, `isDabBrushResponseId('pen','brush')` true, `:849` root-export pin; file green (54 tests). |
| 3 | suy-03: the stamp tip loop is `if (b.photoTips === undefined \|\| (this.dabPhotoPrint && s.sprayCmdPrint)) {`; new pointerdown-only `Stroke.sprayCmdPrint` defaults false in the `scriptBegin` literal, computes `const sprayCmdPrint = e.metaKey && tool === 'brush' && this.photoSprayArmed;` BEFORE the retool, enters the pointerdown literal, never recorded; the tip colour source condition is `b.photoTips !== undefined && !(this.dabPhotoPrint && s.sprayCmdPrint) && this.tipColorSource !== null`; the dab colour-mode arm is `normal \| auto \| photo` at the snapshot gate, the live bind and the press seam; the `AquarelleGlobalsPanel` dab lock is spray-only (`dabModeLocked = dabColorMode === 'spray'`; reveal title gone) | ✓ VERIFIED | `Engine.ts:546` interface field, `:3005` `sprayCmdPrint: false,`, `:4354` exact compute (immediately before `:4355` the verbatim `tool = 'photoPrint'` retool), `:4376` pointerdown literal, `:5664` exact tip-loop literal, `:5696` exact tip-colour-source literal (never in payload/codec — those paths have no diff); dab arm `aquarelleRecordState.ts:2112`, `AquarelleCanvasLayer.tsx:518`, `PhysicsPaintStudio.tsx:3231` all `(colorMode/mode === 'normal' \|\| ... 'auto' \|\| ... 'photo')`; `AquarelleGlobalsPanel.tsx:218` `const dabModeLocked = dabColorMode === 'spray';`, `:219-221` spray-only title ternary, disabled on the switch `:668` + all five sliders `:677,:686,:695,:704,:713`; the reveal title string is gone everywhere; `photoPrint.test.ts:1036-1052` sprayCmdPrint pin + `:1063-1066` tip-loop/source pins; `enginePhotoTips.test.ts` new describe `quick 261230-suy — the print scatters with a bag` (4 behaviour tests), file green (51 tests); `aquarelleRecordState.photoTipsRecord.test.ts` snapshot matrix (pen spray bag, reveal+dab bag, reveal+dab+pen, spray still locks); `AquarelleGlobalsPanel.test.ts` reveal-interactive rewrite + Pen 1B group test; `PhysicsPaintStudio.test.ts:10963` dab-arm pin; app targeted suites green (734 tests). |
| 4 | suy-04: the probe `photo-tips` scenario appends `penPrint` and `revealDabScatter` (pass folded into `photoTipsCapture.pass`; `rows` keys appended after `jitter`; `PHOTO_TIPS_ROWS` extended); `baselines/photo-tips.json` re-recorded and EVERY OTHER baseline byte-identical; the skill docs describe the new laws; the full gate chain green; payload/codec/AQTL untouched; no new dependency; SUMMARY written with suy-01..suy-04 evidence and acceptance rows 1-11 PENDING | ✓ VERIFIED | `probe.ts:820` `tool?: … \| 'photoPrint'`, synthetic `photoBaseCanvas` `:18253+`, rows `:18288+` (penPrint) and `:18325+` (revealDabScatter), `photoTipsCapture.rows` appends both `:18409-18410` and folds into `.pass`, `engine.setPhotoBase(null)` restore; `harness.test.ts:4956-4957` PHOTO_TIPS_ROWS = `[...,'penPrint','revealDabScatter']`, row tests `:5122+` / `:5137+`; fresh probe run exit 0 → digests `cc32bb42 / b6f646f5 / d4116587 / 67623388`; `node compare.mjs photo-tips` → `RESULT: PASS — all 12 fields equal`; baseline rows: `penPrint` pass true liveDigest=replayDigest `b5247ce4`, left redShare 0.9979 / right blueShare 0.9991 / far zeros, `revealDabScatter` pass true scatterDigest=replayDigest=replayDigestB `9e906cc9`, singleDigest `b6f646f5`, sourceCalls 545 = tipColorsLength 545; `git diff --stat cd9938729..HEAD -- baselines/` = only `photo-tips.json` (+98/-26); 5 skill docs changed (`.claude/skills/efx-paint-photo-placement/SKILL.md`, `efx-paint-solid-bristle/SKILL.md`, `.../references/shared-engine.md`, `.../references/photo-tips.md`, `efx-paint-auto-color/SKILL.md`); payload/codec/AQTL diff empty, package.json/lockfile untouched; `261230-suy-SUMMARY.md` exists (untracked) with the 3 commits `b0aee945b` / `ab0cc7ecb` / `d86aa740e` and acceptance rows PENDING. |

**Score:** 4/4 truths verified (0 present, behavior-unverified)

### Required Artifacts

| Artifact | Expected | Status | Details |
| -------- | -------- | ------ | ------- |
| `packages/efx-watercolor/src/playground/shaders.ts` | additive neutral print exports | ✓ VERIFIED | +17 lines only; `:2279` `BRISTLE_PRINT_GATHER_NEUTRAL` from the extended `BRISTLE_GATHER`; `:4660-4663` four `*PrintNeutralFS` via the shipped helpers; existing exports untouched. |
| `packages/efx-watercolor/src/playground/Engine.ts` | guard, neutral gather branch, sprayCmdPrint, tip loop/source | ✓ VERIFIED | `:5425` guard; `:970` field; `:6748-6755` `printGatherNeutralProgram`; `:6810` non-surface branch; `:546/:3005/:4354/:4376` `sprayCmdPrint`; `:5664` tip loop; `:5696` tip colour source; +58 lines. |
| `packages/efx-watercolor/src/playground/brushBridge.ts` | `isBristleResponseId` + widened attach gate + dab id | ✓ VERIFIED | `:343-344`; `:300` attach gate; `photoSurface` kept for `sprayDefaultMask`/`solidPressureSize`; `:366` dab brush arm. |
| `packages/efx-watercolor/src/playground/index.ts` | root export | ✓ VERIFIED | `:79` `isBristleResponseId,`. |
| `packages/efx-watercolor/src/playground/photoPrint.test.ts` | guard + neutral print pins rewrite | ✓ VERIFIED | PRINT_GUARD `:381`, NEUTRAL_PRINT_BRANCH `:387`, neutral-gather pins `:557-580`, admission `:695+`, sprayCmdPrint pin `:1036-1052`, tip-loop/source pins `:1063-1066`; 49 tests green. |
| `packages/efx-watercolor/src/playground/enginePhotoTips.test.ts` | behaviour tests | ✓ VERIFIED | new describe `quick 261230-suy — the print scatters with a bag` (4 tests) with `StrokeLike`/`EngineInternals`/`MakeOptions`/`penBrush` helpers; 51 tests green. |
| `packages/efx-watercolor/src/playground/solidMarker.test.ts` | comment-stripped count pins | ✓ VERIFIED | `:802` `.toBe(13)`, `:1263` `.toBe(10)`, `:1264` `.toBe(4)`; 58 tests green. |
| `packages/efx-watercolor/src/playground/brushBridge.test.ts` | `isBristleResponseId` + dab id + attach + root export | ✓ VERIFIED | new describe at `:800+`; attach-bag `:682`; `isDabBrushResponseId('pen','brush')` true; root-export pin `:849`; 54 tests green. |
| `app/src/components/physic-paint/view/aquarelleRecordState.ts` | spray arm + dab arm | ✓ VERIFIED | import `:58`; spray arm `:2109`; dab arm `:2112`; `isSurfaceBristleResponseId` kept at `:2079` / `:2090`. |
| `app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx` | live gates + armed + pair record + tip wrapper | ✓ VERIFIED | import swap `:30`; `:515` spray; `:518` dab arm; `:572` `setPhotoSprayArmed`; pair record gate `:1096-1097`; tip wrapper `:1215-1225`. |
| `app/src/components/physic-paint/engine/aquarelleLayerContract.test.ts` | live-gate source pins | ✓ VERIFIED | describe `quick 261230-suy live photo gates` `:928-951` (3 pins). |
| `app/src/components/physic-paint/PhysicsPaintStudio.tsx` | press-seam dab arm | ✓ VERIFIED | `:3231` `(mode === 'normal' \|\| mode === 'auto' \|\| mode === 'photo') && … isDabBrushResponseId(...)`. |
| `app/src/components/physic-paint/view/PhysicsPaintAutoColorPanels.tsx` | `autoColorSprayDisabled` | ✓ VERIFIED | `:88` `!isBristleResponseId(aquarelleSelectedTipId.value)`. |
| `app/src/components/physic-paint/view/AquarelleGlobalsPanel.tsx` | spray-only dab lock | ✓ VERIFIED | `:218` lock; `:219-221` spray-only title; disabled switch `:668` + 5 sliders `:677/:686/:695/:704/:713`; reveal title removed. |
| `app/src/components/physic-paint/view/aquarelleRecordState.photoTipsRecord.test.ts` | snapshot matrix rewrite | ✓ VERIFIED | pen spray bag, reveal+dab bag, reveal+dab+pen, spray still locks added; file green. |
| `app/src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts` | reveal-interactive + Pen 1B | ✓ VERIFIED | reveal-interactive rewrite + Pen 1B group test; 73 tests green. |
| `app/src/components/physic-paint/view/PhysicsPaintAutoColorMenu.test.ts` | pen enabled / round disabled | ✓ VERIFIED | PANELS_SOURCE `isBristleResponseId` pin; 38 tests green. |
| `app/src/components/physic-paint/view/RightPanelColorModesTab.test.ts` | pen enabled / round disabled | ✓ VERIFIED | file green. |
| `app/src/components/physic-paint/PhysicsPaintStudio.test.ts` | dab-arm pin | ✓ VERIFIED | `:10963` `(mode === 'normal' \|\| mode === 'auto' \|\| mode === 'photo') &&`; 545 tests green. |
| `packages/efx-watercolor/probe/medium-engine/probe.ts` | `penPrint` + `revealDabScatter` rows | ✓ VERIFIED | `:820` tool union; synthetic photo base `:18253+`; rows `:18288+` / `:18325+`; appended `:18409-18410`; folds into `.pass`; `setPhotoBase(null)` restore. |
| `packages/efx-watercolor/probe/medium-engine/harness.test.ts` | `PHOTO_TIPS_ROWS` extended | ✓ VERIFIED | `:4956-4957` in the list; row tests `:5122+` (penPrint) and `:5137+` (revealDabScatter). |
| `packages/efx-watercolor/probe/medium-engine/baselines/photo-tips.json` | re-recorded | ✓ VERIFIED | 7 rows all pass; `penPrint` live=replay `b5247ce4`; `revealDabScatter` scatter `9e906cc9` = replay = replayB, single `b6f646f5`; only baseline changed. |
| `.claude/skills/efx-paint-photo-placement/SKILL.md` | Pen 1B admitted; neutral print gathers | ✓ VERIFIED | diff read (+53/-…); an uncommitted IN-01 fix (review) edits the stale parenthetical to `this.photoSprayArmed`. |
| `.claude/skills/efx-paint-solid-bristle/SKILL.md` | Pen exception keywords | ✓ VERIFIED | diff read (+4/-…). |
| `.claude/skills/efx-paint-solid-bristle/references/shared-engine.md` | Pen exception note | ✓ VERIFIED | diff read (+28/-…). |
| `.claude/skills/efx-paint-solid-bristle/references/photo-tips.md` | pen in the sets; reveal + dab scatter | ✓ VERIFIED | diff read (+177/-…). |
| `.claude/skills/efx-paint-auto-color/SKILL.md` | pen in the spray/dab sets | ✓ VERIFIED | diff read (+56/-…). |
| `.planning/quick/261230-suy-…/261230-suy-SUMMARY.md` | evidence + PENDING rows | ✓ VERIFIED | 3 commits listed; acceptance rows 1-11 verbatim PENDING. |

### Key Link Verification

| From | To | Via | Status | Details |
| ---- | -- | --- | ------ | ------- |
| `shaders.ts` | `Engine.ts` | `BRISTLE_PRINT_GATHER_NEUTRAL` + the four `*PrintNeutralFS` → `S.bristle*PrintNeutralFS` inside `printGatherNeutralProgram` | WIRED | `shaders.ts:2279/4660-4663` exports; `Engine.ts:6750-6753` exact `this.g.program(S.bristle…PrintNeutralFS)` references in the lazy literal. |
| `Engine.ts` (`gatherProgram`) | `Engine.ts` (`printGatherNeutralProgram`) | non-surface branch returns `printGatherNeutralProgram(which)` when `dabPhotoPrint` | WIRED | `Engine.ts:6810` sits after the `isSurfaceBristleResponse` block closes and before `if (this.basePickupActive()) return this.baseGatherProgram(which, false);`; covers the 4 `which` values; layer path uses the same `gatherProgram`. |
| `Engine.ts` (`pointerdown`) | `Engine.ts` (`stamp` tip loop + tip colour source) | `const sprayCmdPrint` → `Stroke.sprayCmdPrint` → conditions | WIRED | `:4354` computed before the verbatim retool `:4355`; `:4376` literal; `:5664` and `:5696` consume `s.sprayCmdPrint`; `:3005` default false; never in payload/codec (no diff there). |
| `brushBridge.ts` | `aquarelleRecordState.ts` / `PhysicsPaintStudio.tsx` | `isBristleResponseId` root export → spray/dab arms; `isDabBrushResponseId('brush')` → `isBristleResponseId` | WIRED | `index.ts:79`; `aquarelleRecordState.ts:58` import + `:2109` + `:2112`; `brushBridge.ts:366`; `PhysicsPaintStudio.tsx:3231`. |
| `AquarelleCanvasLayer.tsx` | `aquarelleRecordState.ts` | live gates mirror the snapshot gate; the tip-source wrapper records the base-colour `tipColors` pair | WIRED | `:515-518` mirror the snapshot gate; pair record gate `:1096-1097`; tip wrapper `:1215-1225`; probe `revealDabScatter` proves live=replay (scatterDigest == replayDigest == replayDigestB `9e906cc9`) and scatter differs from single. |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| -------- | ------------- | ------ | ------------------ | ------ |
| `Engine.gatherProgram` (Pen 1B print path) | gather program (`bristleDeposit`/`bristleCover`/`bristleCoverLayer`/`bristleMarker`) | `printGatherNeutralProgram` → `BRISTLE_PRINT_GATHER_NEUTRAL` (extended `BRISTLE_GATHER`) + `photoPrintDeposit/Cover/Marker` reading `photoBaseTarget` behind `photoPrintBound()` | Yes — probe `penPrint`: left redShare 0.9979 (red half), right blueShare 0.9991 (blue half), far region sums exactly 0 | ✓ FLOWING |
| Reveal + dab scatter record | `{ photoTips, tipColors }` pair | tip-source wrapper → `strokeTipColors` → snapshot pair gate → recorded payload → replay scatter | Yes — probe `revealDabScatter`: scatterDigest `9e906cc9` == replayDigest == replayDigestB, singleDigest `b6f646f5` (differs), sourceCalls 545 = tipColorsLength 545 | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| Package suites touched by the quick | `pnpm --dir packages/efx-watercolor exec vitest run src/playground/{photoPrint,enginePhotoTips,brushBridge,solidMarker,scattering}.test.ts` | 5 files, 279 passed | ✓ PASS |
| App suites touched by the quick | `pnpm --dir app exec vitest run <6 touched test files>` | 6 files, 734 passed | ✓ PASS |
| Package type/check | `pnpm --dir packages/efx-watercolor run check` | exit 0 | ✓ PASS |
| App typecheck | `pnpm --dir app exec tsc --noEmit` | exit 0 | ✓ PASS |
| Full package vitest | `pnpm --dir packages/efx-watercolor exec vitest run` | 80 files, 2170 passed \| 8 skipped | ✓ PASS |
| Full app vitest | `pnpm --dir app exec vitest run` | 3 failed \| 533 passed \| 2 skipped — failures are the tolerated pre-existing `PhysicsPaintReferenceGhost` (x8), `PhysicsPaintLoopClipRail` (x1), `projectIoFailureDialog` (x1); none in a file this quick touched | ✓ PASS (tolerated pre-existing failures only) |

### Probe Execution

| Probe | Command | Result | Status |
| ----- | ------- | ------ | ------ |
| photo-tips gate (fresh headless-Chrome run) | `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate photo-tips --scenario photo-tips` | exit 0; 512×512; paper `cc32bb42` / transparent `b6f646f5` / white `d4116587` / pigment `67623388` | ✓ PASS |
| committed baseline compare | `node packages/efx-watercolor/probe/medium-engine/compare.mjs photo-tips` | `RESULT: PASS — all 12 fields equal (photo-tips vs baseline)` | ✓ PASS |
| penPrint row | baseline `photoTipsCapture.rows.penPrint` | pass true; liveDigest == replayDigest `b5247ce4`; left redShare 0.9979 > blueShare; right blueShare 0.9991 > redShare; far sums all 0 | ✓ PASS |
| revealDabScatter row | baseline `photoTipsCapture.rows.revealDabScatter` | pass true; scatterDigest == replayDigest == replayDigestB `9e906cc9`; singleDigest `b6f646f5` differs; sourceCalls 545 == tipColorsLength 545 | ✓ PASS |
| other baselines byte-identical | `git diff --stat cd9938729..HEAD -- packages/efx-watercolor/probe/medium-engine/baselines/` | only `photo-tips.json` changed (+98/-26) | ✓ PASS |

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ----------- | ----------- | ------ | -------- |
| suy-01 | plan 01 Task 1 | Pen 1B photo reveal — guard + neutral print gathers | ✓ SATISFIED | Truth 1 — guard `Engine.ts:5425`, neutral exports `shaders.ts:2279/4660-4663`, branch `Engine.ts:6810`, `printGatherNeutralProgram` `:6748-6755`. |
| suy-02 | plan 01 Task 2 | `isBristleResponseId` + widened attach/spray/dab gates | ✓ SATISFIED | Truth 2 — `brushBridge.ts:343-344`, root export `index.ts:79`, attach gate `:300`, three spray gates, dab arm `:366`. |
| suy-03 | plan 01 Tasks 1-2 | Dab brush in Photo reveal — scatter, `sprayCmdPrint`, colour arms, spray-only lock | ✓ SATISFIED | Truth 3 — `Engine.ts:4354/4376/5664/5696`, app arms at 3 seams, `AquarelleGlobalsPanel.tsx:218-221`. |
| suy-04 | plan 01 Task 3 | probe rows + re-recorded baseline + docs + gates | ✓ SATISFIED | Truth 4 — probe/harness/baseline, compare PASS, 5 skill docs, gate chain green. |

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| — | — | None | — | No `TBD`/`FIXME`/`XXX` debt markers in the changed `.ts`/`.tsx` files; no `.skip`/`.only` in touched tests; additive-only shader diff; no stub or placeholder; payload/codec/AQTL untouched; no new dependency (package.json / lockfile untouched). |

### Human Verification Required

The spec's 11 live-UAT acceptance rows are pending (SUMMARY marks them PENDING; project rule: no done before UAT). All automated evidence is green.

#### 1. Pen 1B photo reveal look

**Test:** Photo reveal ON, Pen 1B, reveal stroke over the photo.
**Expected:** the photo pixels are revealed through the pen's tip; light press faint, firm press full, repeated passes accumulate; Opacity / Edge blur behave as on the Medium rows.
**Why human:** live visual look of the revealed photo through the Pen 1B tip (spec acceptance row 1).

#### 2. Pen 1B reveal with no photo

**Test:** Photo reveal ON, Pen 1B, no photo on the key.
**Expected:** nothing paints.
**Why human:** live check that no paint appears without a bound photo base (spec acceptance row 2).

#### 3. Reveal + dab scatter

**Test:** Photo reveal ON, Dab brush ON (e.g. Solid Bristle), reveal stroke.
**Expected:** the reveal stroke scatters: each tip reveals the photo at its landing position; undo/redo, leave-reopen and Play Script bake replay identically.
**Why human:** live scatter look and replay identity through undo/redo and Play Script (spec acceptance row 3).

#### 4. Reveal with dab off

**Test:** Photo reveal ON, Dab brush OFF, reveal stroke.
**Expected:** single tip (unchanged).
**Why human:** live regression check of the single-tip path (spec acceptance row 4).

#### 5. Watercolor scatter reveal

**Test:** Photo reveal ON, Dab brush ON, Watercolor response.
**Expected:** scatter reveal (fluid reveal law unchanged).
**Why human:** live regression check of the watercolor reveal scatter (spec acceptance row 5).

#### 6. Pen 1B photo spray + Cmd print

**Test:** Photo spray ON, Pen 1B (photo placement on the key).
**Expected:** the spray paints photo-coloured pen tips; the spray panel is enabled on Pen 1B; Cmd + press on the pen spray = plain single-tip print.
**Why human:** live spray tip colours and the Cmd-print gesture (spec acceptance row 6).

#### 7. Dab group on Pen 1B, Solid color

**Test:** Solid color, Dab brush ON, Pen 1B.
**Expected:** the Paint-tab Dab brush group shows on Pen 1B and the pen scatters normal-colour pen dabs (per-response memory).
**Why human:** live panel visibility and dab scatter look (spec acceptance row 7).

#### 8. Spray lock vs reveal interactive

**Test:** Photo spray mode ON vs Photo reveal mode ON.
**Expected:** spray: the Dab brush group stays locked with its title; reveal: the group is interactive (Quick 21 lock removed for reveal only).
**Why human:** live disabled state, hover title and interactivity (spec acceptance row 8).

#### 9. Reveal + dab + Pen 1B together

**Test:** Photo reveal ON + Dab brush ON + Pen 1B.
**Expected:** scatter reveal with the pen tip (both features together).
**Why human:** live combined behaviour (spec acceptance row 9).

#### 10. Toggle dab off mid-session

**Test:** Photo reveal ON + Dab brush ON, then toggle Dab OFF and paint again.
**Expected:** the next stroke is the single-tip print; the recorded strokes replay their own shape.
**Why human:** live toggle behaviour and replay of mixed recorded strokes (spec acceptance row 10).

#### 11. Existing records and baselines

**Test:** Existing records, existing baselines.
**Expected:** unchanged — every existing baseline digest byte-identical; no payload/codec/AQTL change.
**Why human:** live smoke check of existing records in the running app (spec acceptance row 11); the baseline digests and payload/codec/AQTL are verified programmatically (only `baselines/photo-tips.json` changed).

### Gaps Summary

No code gaps. All 4 must-have truths are VERIFIED against the codebase (guard, neutral print gathers, `isBristleResponseId` + widened gates, `sprayCmdPrint` scatter + tip-colour pair, spray-only dab lock, probe rows + re-recorded baseline, skill docs). All artifacts exist and are substantive and wired; all 5 key links are WIRED; the level-4 data-flow traces end in real data (fresh probe capture reproduces the baseline: `compare.mjs photo-tips` PASS all 12 fields equal); the gate chain is green (targeted package 279 / targeted app 734; package check 0; app tsc 0; full package 2170 passed | 8 skipped; full app 533 passed with only the tolerated pre-existing failures).

The phase remains `human_needed` because the spec's 11 Acceptance rows are live-UAT items (visual look, scatter in the running app, replay via undo/redo/Play Script) — the SUMMARY marks them PENDING and the project rule is no done before UAT.

Informational notes (non-blocking):
- Working tree carries an uncommitted edit to `.claude/skills/efx-paint-photo-placement/SKILL.md` applying the 261230-suy-REVIEW.md IN-01 doc fix (stale parenthetical replaced by `this.photoSprayArmed`); the quick directory and `67-BEADS-RECALL.md` are also uncommitted (orchestrator commits).
- TDD note: the three commits (`b0aee945b`, `ab0cc7ecb`, `d86aa740e`) are single feat commits without separate RED/GREEN commits — declared in the SUMMARY as the landed-as-single-commit path.

---

_Verified: 2026-12-31T11:08:30Z_
_Verifier: Claude (gsd-verifier)_
