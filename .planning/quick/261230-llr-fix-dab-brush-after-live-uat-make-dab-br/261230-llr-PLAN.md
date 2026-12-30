---
phase: 261230-llr-fix-dab-brush-after-live-uat-make-dab-br
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - app/src/components/physic-paint/view/aquarelleAutoColor.ts
  - app/src/components/physic-paint/view/aquarelleAutoColor.test.ts
  - app/src/components/physic-paint/view/PhysicsPaintAutoColorPanels.tsx
  - app/src/components/physic-paint/view/PhysicsPaintAutoColorMenu.tsx
  - app/src/components/physic-paint/view/PhysicsPaintAutoColorMenu.test.ts
  - app/src/components/physic-paint/view/RightPanelColorModesTab.tsx
  - app/src/components/physic-paint/view/RightPanelColorModesTab.test.ts
  - app/src/components/physic-paint/view/PhysicsPaintRightPanel.tsx
  - app/src/components/physic-paint/view/PhysicsPaintRightPanel.test.ts
  - app/src/components/physic-paint/view/PhysicsPaintRightSidebar.test.ts
  - app/src/components/sidebar/ForegroundBackgroundSwatch.tsx
  - app/src/components/sidebar/ForegroundBackgroundSwatch.test.ts
  - app/src/components/physic-paint/view/physicsPaintShortcutsHelp.ts
  - app/src/components/physic-paint/view/physicsPaintShortcutsHelp.test.ts
  - app/src/components/physic-paint/view/aquarelleRecordState.ts
  - app/src/components/physic-paint/view/aquarelleRecordState.photoTipsRecord.test.ts
  - app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx
  - app/src/components/physic-paint/PhysicsPaintStudio.tsx
  - app/src/components/physic-paint/PhysicsPaintStudio.test.ts
  - app/src/components/physic-paint/view/AquarelleGlobalsPanel.tsx
  - app/src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts
  - .claude/skills/efx-paint-solid-bristle/references/photo-tips.md
  - .claude/skills/efx-paint-solid-bristle/SKILL.md
  - .claude/skills/efx-paint-auto-color/SKILL.md
  - .claude/skills/efx-studio-paint/SKILL.md
  - .planning/quick/261230-llr-fix-dab-brush-after-live-uat-make-dab-br/261230-llr-SUMMARY.md
autonomous: true
requirements: [llr-01, llr-02, llr-03, llr-04, llr-05, llr-06]

estimate:
  tokens: 65000
  raw_tokens: 65000
  tasks: 3
  confidence: low

must_haves:
  truths:
    - "llr-01: four colour modes restored + independent dab toggle — `AquarelleColorMode` = 'photo' | 'spray' | 'auto' | 'normal'; `aquarelleColorMode()` precedence reveal > spray > auto > normal; `cycleAquarelleColorMode` 4-step ring normal → Auto color → Photo reveal → Photo spray → normal; `AutoColorAccordionId` 4 ids; `aquarelleAccordionIdForColorMode` 4 mappings; `aquarelleDabBrushEnabled` / `setAquarelleDabBrushEnabled` a plain compare-then-write session-only toggle — no colour-mode setter clears it, it clears nothing, never persisted (`persistAquarelleAutoColor` keeps exactly its five keys: enabled, gridPx, photoRevealOpacity, resamplePx, source)."
    - "llr-02: the Paint tab renders the 'Dab brush' group in `AquarelleGlobalsPanel.tsx` when `activeTool !== 'lift'` AND `isDabBrushResponseId(aquarelleBrushForActiveTool().brushId, activeTool)` (8 Medium surface responses on the Medium tool AND 11 watercolor responses on the Watercolor tool): wrapper `data-testid=\"aquarelle-param-group-dabBrush\"`, `<RuleSectionHeader text=\"Dab brush\" />`, one GlobalSwitch testId `aquarelle-dab-brush-toggle` label 'Dab brush' bound to the toggle, then FIVE GlobalSliders bound to the shared `aquarellePhotoTips` / `setAquarellePhotoTips` (Dabs min PHOTO_TIPS_COUNT_MIN max PHOTO_TIPS_COUNT_MAX; Spread 0..100 → /100; Size jitter 0..100 → /100; Rotation jitter 0..100 → /100; Opacity jitter 0..100 → /100), disabled while OFF; NO photo requirement (no photo-availability read)."
    - "llr-03: the three dab gates key on the toggle — snapshot `aquarelleRecordState.ts` (~L2025): dab branch = `aquarelleDabBrushEnabled.value && (colorMode === 'normal' || colorMode === 'auto') && isDabBrushResponseId(selection.brushId, aquarelleActiveTool.value)` under the unchanged outer `aquarelleActiveTool.value !== 'lift'` guard; live `AquarelleCanvasLayer.tsx` (~L504-566): `dabEnabledForSelection` = the same toggle condition with the not-lift guard, photoTips binds when `sprayEnabledForSelection || dabEnabledForSelection`, `engine.setPhotoSprayArmed(sprayEnabledForSelection)` UNCHANGED; press seam `PhysicsPaintStudio.tsx` (~L3217): dab branch = `aquarelleDabBrushEnabled.peek() && (mode === 'normal' || mode === 'auto') && aquarelleActiveTool.peek() !== 'lift' && isDabBrushResponseId(aquarelleBrushForActiveTool().brushId, aquarelleActiveTool.peek())` → `pushAquarellePhotoTipSource(() => null)`; the spray branches stay byte-identical; `packages/efx-watercolor/src` is UNTOUCHED (jsj's package work stays as shipped)."
    - "llr-04: every fifth-mode UI surface is reverted — `PhysicsPaintAutoColorMenu` renders 4 accordions (color, auto, reveal, spray) and drops the Paintbrush lucide import; `PhysicsPaintAutoColorPanels` drops DabBrushPanel, `autoColorDabDisabled`, the `dab` sub-tab label and the dab activation branch; `RightPanelColorModesTab` has 4 sub-tabs `['color', 'auto', 'reveal', 'spray']`; `PhysicsPaintRightPanel` drops the `colorModeId === 'dab'` Paintbrush glyph branch and its import; `ForegroundBackgroundSwatch` drops the `'dab'` colorSource case, the dabBrush read, the Paintbrush glyph and the dab title; `physicsPaintShortcutsHelp` R entry is 'Cycle colour mode: normal → Auto color → Photo reveal → Photo spray'; mixed case only."
    - "llr-05: the 9 app test files jsj touched are updated to the toggle model (4-mode ring + toggle independence in aquarelleAutoColor.test.ts; 4 accordions in PhysicsPaintAutoColorMenu.test.ts; 4 sub-tabs in RightPanelColorModesTab.test.ts; dab expectations reverted in PhysicsPaintRightPanel.test.ts / ForegroundBackgroundSwatch.test.ts / physicsPaintShortcutsHelp.test.ts; lucide pin without Paintbrush in PhysicsPaintRightSidebar.test.ts; toggle-gate matrix in aquarelleRecordState.photoTipsRecord.test.ts; new press-seam pins in PhysicsPaintStudio.test.ts) and `AquarelleGlobalsPanel.test.ts` gains the dab-group describe — every targeted vitest run is green and `tsc --noEmit` is clean."
    - "llr-06: the four skill docs describe the independent-toggle model (photo-tips.md Dab brush section: four colour modes restored, the toggle gate, the Paint-tab group, record option (a) unchanged, package unchanged); `261230-llr-SUMMARY.md` written with per-requirement evidence (llr-01..llr-06) and the live-UAT acceptance rows verbatim marked PENDING; package build + check + vitest green; app tsc clean + full vitest green except the tolerated pre-existing failures; the `photo-tips` probe scenario runs and compares clean with every baseline file unchanged."
  artifacts:
    - app/src/components/physic-paint/view/aquarelleAutoColor.ts
    - app/src/components/physic-paint/view/PhysicsPaintAutoColorPanels.tsx
    - app/src/components/physic-paint/view/PhysicsPaintAutoColorMenu.tsx
    - app/src/components/physic-paint/view/RightPanelColorModesTab.tsx
    - app/src/components/physic-paint/view/PhysicsPaintRightPanel.tsx
    - app/src/components/sidebar/ForegroundBackgroundSwatch.tsx
    - app/src/components/physic-paint/view/physicsPaintShortcutsHelp.ts
    - app/src/components/physic-paint/view/aquarelleRecordState.ts
    - app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx
    - app/src/components/physic-paint/PhysicsPaintStudio.tsx
    - app/src/components/physic-paint/view/AquarelleGlobalsPanel.tsx
    - .claude/skills/efx-paint-solid-bristle/references/photo-tips.md
    - .claude/skills/efx-paint-auto-color/SKILL.md
    - .claude/skills/efx-studio-paint/SKILL.md
    - .planning/quick/261230-llr-fix-dab-brush-after-live-uat-make-dab-br/261230-llr-SUMMARY.md
  key_links:
    - from: app/src/components/physic-paint/view/AquarelleGlobalsPanel.tsx
      to: app/src/components/physic-paint/view/aquarelleAutoColor.ts
      via: "GlobalSwitch testId aquarelle-dab-brush-toggle, checked={dabBrushOn} from aquarelleDabBrushEnabled.value, onChange setAquarelleDabBrushEnabled(next)"
    - from: app/src/components/physic-paint/view/AquarelleGlobalsPanel.tsx
      to: app/src/components/physic-paint/view/aquarelleRecordState.ts
      via: "five GlobalSliders reading aquarellePhotoTips.value and calling setAquarellePhotoTips({ count | spread | sizeJitter | rotationJitter | opacityJitter }); visibility from aquarelleBrushForActiveTool().brushId via isDabBrushResponseId"
    - from: app/src/components/physic-paint/view/aquarelleRecordState.ts
      to: app/src/components/physic-paint/view/aquarelleAutoColor.ts
      via: "snapshot gate: aquarelleDabBrushEnabled.value && (colorMode === 'normal' || colorMode === 'auto') && isDabBrushResponseId(selection.brushId, aquarelleActiveTool.value) — spray branch byte-identical"
    - from: app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx
      to: packages/efx-watercolor/src/playground/Engine.ts
      via: "applyLiveConfig: photoTips bound when sprayEnabledForSelection || dabEnabledForSelection; engine.setPhotoSprayArmed(sprayEnabledForSelection) UNCHANGED; package side untouched"
    - from: app/src/components/physic-paint/PhysicsPaintStudio.tsx
      to: app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx
      via: "handleAquarellePhotoTipsPress dab branch (toggle && normal|auto && not lift && isDabBrushResponseId) → pushAquarellePhotoTipSource(() => null) — record option (a) unchanged; spray branch byte-identical"
    - from: app/src/components/physic-paint/view/aquarelleAutoColor.ts
      to: app/src/components/physic-paint/PhysicsPaintStudio.tsx
      via: "four-mode aquarelleColorMode() + 4-step cycleAquarelleColorMode; the independent aquarelleDabBrushEnabled toggle the three gates read"
---

<objective>
Quick 261230-llr — re-fix the Dab brush after the artist's live UAT rejection of quick 261230-jsj.

Artist feedback (verbatim): "There is a big mistale, why you added Dab brush in sub tabs in sidebar ? How I can choose a color and activate dub brush in this way ? its rediculous. I asked in spec to add dab brush mode in all brushes with a toggle, then I can choose color with solid color. Please fix with an autonomous agent or any gsd agent. This quick is approbated except this mistake"

The law (orchestrator fix_design, locked):
- §1 Independent toggle + four colour modes (llr-01): `aquarelleAutoColor.ts` — `AquarelleColorMode` back to `'photo' | 'spray' | 'auto' | 'normal'`; `aquarelleColorMode()` precedence `reveal > spray > auto > normal` (drop the dab step); `aquarelleDabBrushEnabled` + `setAquarelleDabBrushEnabled` become a plain independent setter (compare-then-write only; NO clearing of reveal/spray/auto; remove the dab-clearing lines in `setAquarelleAutoColorEnabled`, `setAquarellePhotoRevealEnabled`, `setAquarellePhotoSprayEnabled`, `deactivateAquarelleAutoColorForManualPick`); never persisted; `AutoColorAccordionId` back to `'color' | 'auto' | 'reveal' | 'spray'`; `AUTO_COLOR_SUB_TAB_LABELS` 4 labels; `aquarelleAccordionIdForColorMode` 4 mappings; `cycleAquarelleColorMode` back to the 4-step `normal → auto → photo → spray → normal`; `activateAutoColorMode` loses the dab branch.
- §2 Toggle UI = Paint-tab "Dab brush" group in `AquarelleGlobalsPanel.tsx` (the fu7 "Photo tips" group idiom): visible when `activeTool !== 'lift'` AND `isDabBrushResponseId(aquarelleBrushForActiveTool().brushId, activeTool)` (8 Medium surface responses on the Medium tool AND 11 watercolor responses on the Watercolor tool; the predicate handles Pen 1B / Blend / Water / Lift); content = `RuleSectionHeader text="Dab brush"` + one `GlobalSwitch` (testId `aquarelle-dab-brush-toggle`, label "Dab brush") bound to `aquarelleDabBrushEnabled` / `setAquarelleDabBrushEnabled`, then FIVE `GlobalSlider` rows bound to the shared `aquarellePhotoTips` / `setAquarellePhotoTips`: Dabs (PHOTO_TIPS_COUNT_MIN..MAX), Spread 0..100 → /100, Size jitter 0..100 → /100, Rotation jitter 0..100 → /100, Opacity jitter 0..100 → /100; sliders disabled while OFF (`!aquarelleDabBrushEnabled.value`); no photo requirement; wrapper `data-testid="aquarelle-param-group-dabBrush"`.
- §3 Gates key on the TOGGLE (llr-03): snapshot `aquarelleRecordState.ts` (~L2025): keep the spray branch byte-identical; dab branch = `aquarelleDabBrushEnabled.value && (colorMode === 'normal' || colorMode === 'auto') && isDabBrushResponseId(selection.brushId, aquarelleActiveTool.value)` (outer `aquarelleActiveTool.value !== 'lift'` guard stays). Live gate `AquarelleCanvasLayer.tsx` (~L504-566): `dabEnabledForSelection` = `aquarelleDabBrushEnabled.value && (colorMode === 'normal' || colorMode === 'auto') && aquarelleActiveTool.value !== 'lift' && isDabBrushResponseId(selection.brushId, aquarelleActiveTool.value)`; photoTips gate stays `spray || dab`; `engine.setPhotoSprayArmed(sprayEnabledForSelection)` UNCHANGED; add the narrow `aquarelleDabBrushEnabled` import/read. Press seam `PhysicsPaintStudio.tsx` (~L3217 `handleAquarellePhotoTipsPress`): dab branch = `aquarelleDabBrushEnabled.peek() && (mode === 'normal' || mode === 'auto') && aquarelleActiveTool.peek() !== 'lift' && isDabBrushResponseId(aquarelleBrushForActiveTool().brushId, aquarelleActiveTool.peek())` → `pushAquarellePhotoTipSource(() => null)`; spray branch byte-identical; else `pushAquarellePhotoTipSource(null)`. Package side ZERO changes (`packages/efx-watercolor/src` stays as shipped by jsj — `isDabBrushResponseId`, Engine work, package tests all stay).
- §4 UI reverts (llr-04): `RightPanelColorModesTab.tsx` `COLOR_MODE_TAB_IDS` back to `['color','auto','reveal','spray']` + remove the dab gate/branch/imports/void read; `PhysicsPaintAutoColorMenu.tsx` back to 4 accordions (remove the dab accordion, the Paintbrush import and the dab reads); `PhysicsPaintAutoColorPanels.tsx` remove `DabBrushPanel`, the `dab` label, the dab branch in `activateAutoColorMode`, `autoColorDabDisabled`; `PhysicsPaintRightPanel.tsx` remove the `colorModeId === 'dab'` glyph branch + void read + Paintbrush import; `ForegroundBackgroundSwatch.tsx` remove the `'dab'` colorSource case, the dabBrush read, the Paintbrush glyph + title; `physicsPaintShortcutsHelp.ts` R entry back to 'Cycle colour mode: normal → Auto color → Photo reveal → Photo spray'.
- §5 Tests (llr-05): the 9 app test files updated to the toggle model + AquarelleGlobalsPanel.test.ts gains the new dab-group describe. Gates: `pnpm --dir packages/efx-watercolor run build && run check && exec vitest run`; `pnpm --dir app exec tsc --noEmit`; `pnpm --dir app exec vitest run` (tolerate pre-existing failures: PhysicsPaintReferenceGhost x8, projectIoFailureDialog, PhysicsPaintLoopClipRail, flaky physicPaintBridge 20 s timeout); photo-tips probe unchanged (`node packages/efx-watercolor/probe/medium-engine/run.mjs --gate photo-tips --scenario photo-tips` + `compare.mjs photo-tips`; baselines untouched).
- §6 Skill docs (llr-06): `photo-tips.md` (Dab brush section → independent Paint-tab toggle, four colour modes restored, the gate, record option (a)), `efx-paint-solid-bristle/SKILL.md`, `efx-paint-auto-color/SKILL.md`, `efx-studio-paint/SKILL.md`.

Purpose: the artist picks Solid color (or any colour mode) and turns the Dab brush on with ONE toggle in the Paint tab — "add dab brush mode in all brushes with a toggle, then I can choose color with solid color".

Requirement map: llr-01 → Task 1; llr-02 → Task 2; llr-03 → Task 1; llr-04 → Task 1; llr-05 → Task 1 + Task 2; llr-06 → Task 3.

Output: four colour modes restored + independent dab toggle; toggle-keyed snapshot/live/press dab gates; Paint-tab "Dab brush" group; every fifth-mode UI surface reverted; updated tests green; updated skill docs; `261230-llr-SUMMARY.md`.
</objective>

<execution_context>
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/workflows/execute-plan.md
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/templates/summary.md
</execution_context>

<context>
@/Users/lmarques/Dev/efx-motion-editor/SPECS/v2.2.1/GSD-QUICK-PROMPT-20-dab-brush-normal-colour.md
@/Users/lmarques/Dev/efx-motion-editor/.planning/quick/261230-jsj-read-specs-v2-2-1-gsd-quick-prompt-20-da/261230-jsj-PLAN.md
@/Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/aquarelleAutoColor.ts
@/Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/PhysicsPaintAutoColorPanels.tsx
@/Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/PhysicsPaintAutoColorMenu.tsx
@/Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/RightPanelColorModesTab.tsx
@/Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/PhysicsPaintRightPanel.tsx
@/Users/lmarques/Dev/efx-motion-editor/app/src/components/sidebar/ForegroundBackgroundSwatch.tsx
@/Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/physicsPaintShortcutsHelp.ts
@/Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/aquarelleRecordState.ts
@/Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx
@/Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/PhysicsPaintStudio.tsx
@/Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/AquarelleGlobalsPanel.tsx

Anchors verified 2026-12-30 against HEAD 07394d1e1 (branch dev; jsj already committed; re-verify with a grep before editing — line numbers drift):

- `app/src/components/physic-paint/view/aquarelleAutoColor.ts`: header L14-30 (the "fifth session-only mode" comment, L19-23); `setAquarelleAutoColorEnabled` L70-81 with the dab clear at L83; `setAquarellePhotoRevealEnabled` L97-105 with dab clear at L105; `setAquarellePhotoSprayEnabled` L115-129 with dab clear at L126 (indented inside `if (next)`); the dab block L136-159 — `export const aquarelleDabBrushEnabled = signal(false);` L146, setter L148-159 with the exclusivity `if (next) { … }` block (auto-OFF + `persistAquarelleAutoColor();` L154) then compare-then-write L157-158; `export type AquarelleColorMode = 'photo' | 'spray' | 'dab' | 'auto' | 'normal';` L170; `aquarelleColorMode()` L171-177 (dab line L175, comment L161-168); `export type AutoColorAccordionId = 'color' | 'auto' | 'reveal' | 'spray' | 'dab';` L180; `aquarelleAccordionIdForColorMode` L187-200 (`case 'dab': return 'dab';` L193-194); `cycleAquarelleColorMode` L215-234 — `case 'spray': setAquarelleDabBrushEnabled(true); return;` L224-226, `case 'dab': setAquarelleDabBrushEnabled(false); return;` L227-229, comment L212-213; `deactivateAquarelleAutoColorForManualPick` L327-335 with the dab clear at L332; `persistAquarelleAutoColor` L365+ UNCHANGED (five keys: enabled, gridPx, photoRevealOpacity, resamplePx, source).
- `app/src/components/physic-paint/view/PhysicsPaintAutoColorPanels.tsx`: header comments L4, L10-18; package import L22-26 (includes `isDabBrushResponseId`); aquarelleAutoColor import L42 (`setAquarelleDabBrushEnabled`); `AUTO_COLOR_SUB_TAB_LABELS` L56-65 (`dab: 'Dab brush'` L63-64); `activateAutoColorMode` L70-83 (final else `setAquarelleDabBrushEnabled(true);` L81); `autoColorSprayDisabled` L88-96 (stays); `autoColorDabDisabled` L103-110 (remove); `PhotoSprayPanel` L233+ (stays); `DabBrushPanel` L344-411 + its comment L339-342 (remove).
- `app/src/components/physic-paint/view/PhysicsPaintAutoColorMenu.tsx`: header comments L4-5, L13-18, L27; lucide import L37 `import { ChevronDown, Image, ImagePlus, Paintbrush, SprayCan } from 'lucide-preact';`; aquarelleAutoColor import incl. `aquarelleDabBrushEnabled` L46; panels import incl. `autoColorDabDisabled` L55, `DabBrushPanel` L58; void reads L85-88 (`void aquarelleDabBrushEnabled.value;` L88); dab accordion block L272-299 (`data-accordion="dab"` L274, `disabled={autoColorDabDisabled(disabled)}` L281, `<Paintbrush size={14} color="#f472b6" aria-hidden="true" />` L285, `<DabBrushPanel disabled={disabled} />` L295, closing `</div>` L299).
- `app/src/components/physic-paint/view/RightPanelColorModesTab.tsx`: header comments L6, L13, L20-21; imports — `autoColorDabDisabled` L28, `DabBrushPanel` L31, `aquarelleDabBrushEnabled` L39; `COLOR_MODE_TAB_IDS` L45 `['color', 'auto', 'reveal', 'spray', 'dab']`; `void aquarelleDabBrushEnabled.value;` L78; tab disabled ternary L101-107 (`id === 'dab' ? autoColorDabDisabled(disabled)` L104-105); panel chain L133-148 — `) : active === 'spray' ? (<PhotoSprayPanel … />) : (<DabBrushPanel disabled={disabled} />)` ending L147.
- `app/src/components/physic-paint/view/PhysicsPaintRightPanel.tsx`: lucide import L3 `import { GripHorizontal, Image, ImagePlus, Paintbrush, SprayCan } from 'lucide-preact';`; aquarelleAutoColor import incl. `aquarelleDabBrushEnabled` L42; `void aquarelleDabBrushEnabled.value;` L283; glyph chain L496-500 — `) : colorModeId === 'dab' ? (<Paintbrush size={14} color="#f472b6" aria-hidden="true" />) :` (reveal keeps the SprayCan fallback).
- `app/src/components/sidebar/ForegroundBackgroundSwatch.tsx`: lucide import L3 `import {Image, ImagePlus, Paintbrush, SprayCan} from 'lucide-preact';`; aquarelleAutoColor import incl. `aquarelleDabBrushEnabled` L9; comment L35-37; `const dabBrush = aquarelleDabBrushEnabled.value;` L75; `colorSource` type L77-82 (`'manual' | 'canvas' | 'photo' | 'reveal' | 'spray' | 'dab'`, dab ternary L81-82); sourceIcon dab branch L121-122; title dab branch L182-183; comment L202 ("five-accordion").
- `app/src/components/physic-paint/view/physicsPaintShortcutsHelp.ts`: comment L55-58; entry L60 `{keys: 'R', description: 'Cycle colour mode: normal → Auto color → Photo reveal → Photo spray → Dab brush'},`.
- `app/src/components/physic-paint/view/aquarelleRecordState.ts`: aquarelleAutoColor import L79 `import { aquarelleColorMode, aquarellePhotoRevealEnabled } from './aquarelleAutoColor';`; doc comment L408-415; snapshot gate L2013-2037 — dab clause L2028-2029 `(colorMode === 'dab' && isDabBrushResponseId(selection.brushId, aquarelleActiveTool.value)))`; `aquarelleBrushForActiveTool` L1745 (exported; `brushId = aquarelleSelectedTipId.value ?? ''`); `aquarelleActiveTool` L343; `aquarellePhotoTips` L424 (defaults count 5, spread 0.5, sizeJitter 0.4, rotationJitter 1, opacityJitter 1); `aquarellePhotoTipsAvailable` L440; `setAquarellePhotoTips` L449-480 (clamps count to PHOTO_TIPS_COUNT_MIN..MAX and the jitters 0..1); payload spreads L2038, L2077.
- `app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx`: `isDabBrushResponseId` import L30; aquarelleAutoColor import L92 `import { aquarelleColorMode, aquarellePhotoRevealEnabled, aquarellePhotoRevealOpacity, aquarellePhotoSprayEnabled } from '../view/aquarelleAutoColor';` (no `aquarelleDabBrushEnabled` yet); `sprayEnabledForSelection` L509-512 (unchanged); `dabEnabledForSelection` L513-515 `colorMode === 'dab' && aquarelleActiveTool.value !== 'lift' && isDabBrushResponseId(selection.brushId, aquarelleActiveTool.value)`; `photoTips: sprayEnabledForSelection || dabEnabledForSelection ? { … } : undefined` L552-560 (unchanged); `engine.setPhotoSprayArmed(sprayEnabledForSelection);` L566 (UNCHANGED); comments L504-507, L546-551, L562-565.
- `app/src/components/physic-paint/PhysicsPaintStudio.tsx`: aquarelleRecordState import L113 `import { aquarelleActiveTool, selectAquarellePaintTool } from './view/aquarelleRecordState';`; aquarelleAutoColor import L121 (single line, no `aquarelleDabBrushEnabled` yet); '@efxlab/efx-watercolor' import L408 `import { DEFAULT_SOLID_TUNING, type AquarelleStroke, type AquarelleStrokePayload, type SheetSnapshot } from '@efxlab/efx-watercolor';`; `handleAquarellePhotoTipsPress` L3217-3233 — dab branch L3219-3222 (`if (mode === 'dab' && aquarelleActiveTool.peek() !== 'lift') { pushAquarellePhotoTipSource(() => null); return; }`), spray guard L3225-3229, sampler L3231-3232; `onPhotoTipsPress: handleAquarellePhotoTipsPress,` L12459; memo dep `[buildAquarellePickSource]` unchanged.
- `app/src/components/physic-paint/view/AquarelleGlobalsPanel.tsx`: imports L58-105 — NO '@efxlab/efx-watercolor' import yet; './aquarelleRecordState' import L68-90; NO './aquarelleAutoColor' import; `GlobalSlider` L110-145 (props label / value / min / max / invert / disabled / onChange / onCommit; renders `<SliderStepper studioBar label={props.label} … step={1} ariaLabel={props.label} />` in `div.physics-paint-option-row.aquarelle-param-row`); `GlobalSwitch` L147-169 (props label / checked / onChange / testId / disabled; `<button type="button" role="switch" aria-checked={props.checked ? 'true' : 'false'} data-testid={props.testId} onClick={() => props.onChange(!props.checked)}>`); render-body narrow reads L181-189 (`const activeTool = aquarelleActiveTool.value;` L181; `const wetAvailable = aquarelleHasWetPaint.value;` L188); Grain block L607-614; `{groups.map((group) => (` L616-630; `<AquarelleUserResponseDialog />` L634.
- App test anchors (exact): `aquarelleAutoColor.test.ts` — imports L30 (`aquarelleDabBrushEnabled`) / L44 (`setAquarelleDabBrushEnabled`); beforeEach L50-63 (dab guard L56-58); cycle test L339-393; accordion map test L548-559; jsj describe L759-858; five-keys test stays. `PhysicsPaintAutoColorMenu.test.ts` — header L12-13; imports L24 lucide (`Paintbrush`), L64 `DabBrushPanel`, L78 `aquarelleDabBrushEnabled`, L88 `setAquarelleDabBrushEnabled`; `PANEL_COMPONENTS` L108; `ACCORDION_IDS` L153; guard L241-242; five-accordion test L272-345 (dab bits L312, L338-342); disabled test L534-547 (`menuButtons.length` 12); five-roots test L834-850; source pin loop L983; COMBINED_SOURCE pins L1004-1008; studioBar test L1429-1456; jsj describe L1458-1672. `RightPanelColorModesTab.test.ts` — header L7; imports `DabBrushPanel` L49, `setAquarelleDabBrushEnabled` L62; `PANEL_TYPES`; `TAB_IDS` / `TAB_LABELS` L93-94; beforeEach guard L153-154; five-tabs test L169; fifth-mode block L247-254; enabled loop L368-402 (loop L372, dab gate block L376-402); `for (const id of TAB_IDS)` L430. `ForegroundBackgroundSwatch.test.ts` — imports L61 (`aquarelleDabBrushEnabled`) / L67 (`setAquarelleDabBrushEnabled`); `FG_TITLE_DAB` L104; guard L158-159; dab test L246-265; precedence test L267-283. `PhysicsPaintRightPanel.test.ts` — imports L35 (`setAquarelleDabBrushEnabled`); lucide mock L157 `Paintbrush: Icon`; afterEach guard L1269-1270 + L1279; test name L1274; dab glyph block L1315-1324. `PhysicsPaintRightSidebar.test.ts` L176-180 lucide pin. `physicsPaintShortcutsHelp.test.ts` L114. `aquarelleRecordState.photoTipsRecord.test.ts` — header L17-19; imports L33-41; beforeEach L143-164 (guard L151-152); jsj describe L585-711 (sink twin L685-710). `PhysicsPaintStudio.test.ts` — photo-free source pin L10905-10922 (`photoTipsPhotoAvailable`); handler pins L10924-10973. `AquarelleGlobalsPanel.test.ts` — helpers `textContent` L158, `renderPanel` L187, `collectLabels` L191, `collectOrderedLabels` L211, `findTestId` L400, `renderedSliders` L1602; beforeEach L357-395 (`aquarelleActiveTool.value = 'brush'` L362, `aquarelleSelectedTipId.value = null` L370, `aquarellePhotoTips.value = { count: 5, spread: 0.5, sizeJitter: 0.4, rotationJitter: 1, opacityJitter: 1 }` L384-390); './aquarelleRecordState' import L51-80 includes `aquarellePhotoTips`.

Key conventions:
- Preact + @preact/signals (efx-preact-reactivity): narrow `.value` reads in render bodies, `.peek()` in handlers/setters, compare-then-write setters, passive `void sig.value;` only where a subscriber must stay alive, no `useState`, no render-body signal writes.
- pnpm from the repo root only: `pnpm --dir app exec vitest run <files>`, `pnpm --dir app exec tsc --noEmit`, `pnpm --dir packages/efx-watercolor run build|check`, `pnpm --dir packages/efx-watercolor exec vitest run`. NEVER watch mode. Do NOT run the dev server — the artist runs the app. Never push.
- tsconfig `noUnusedLocals` / `noUnusedParameters` — no dead imports (drop `Paintbrush` everywhere the glyph is removed; drop every dab import that loses its last use).
- UI copy mixed case only ("Dab brush", never "DAB BRUSH"; no uppercase transform).
- Source-text pin tests read files via `readFileSync(fileURLToPath(new URL(...)))` — pins on source strings land in the same task as the source edits.
- Record option (a) stays exactly as jsj shipped it: the press seam pushes `() => null` and the layer wrapper's null-sample fallback records the base colour per emitted tip; ZERO codec / Roto / AQTL change; `packages/efx-watercolor/src` must stay UNTOUCHED (do not edit package sources or package tests — jsj is committed at HEAD 07394d1e1).
- `persistAquarelleAutoColor` keeps exactly its five keys (enabled, gridPx, photoRevealOpacity, resamplePx, source) — the dab toggle is session-only and never persisted.
- The Photo spray law is byte-identical: `sprayEnabledForSelection`, `engine.setPhotoSprayArmed(sprayEnabledForSelection)`, the spray snapshot branch, the spray press branch, `PhotoSprayPanel`, the Photo opacity row and Default button.
- `isDabBrushResponseId(brushId, tool)` (package, as shipped by jsj): tool 'brush' → the 8 Medium surface responses (`isSurfaceBristleResponseId`); tool 'watercolor' → the 11 watercolor responses (`isWatercolorResponseId`) — both through ONE `presetFor` (an unknown id falls back to 'round', a watercolor preset); every other tool → false. `isDabBrushResponseId('', 'brush') === false` (the default panel fixture brush + null tip stays hidden on Medium; `isDabBrushResponseId('', 'watercolor') === true`).
- Tolerated pre-existing app test failures (leave alone; fix any NEW failure in a file this plan touched; do not touch unrelated failures): `src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts` (x8, `scratchCtx.getImageData is not a function`), `src/lib/projectIoFailureDialog.test.ts`, `src/components/physic-paint/view/PhysicsPaintLoopClipRail.test.ts`, flaky `physicPaintBridge.test.ts` 20 s timeout under full-suite load.
- Use the Write/Edit tools — never heredocs.
</context>

<tasks>

<task type="tracer" tdd="true">
  <name>Task 1: Restore the four colour modes, make the Dab brush an independent session-only toggle, key the snapshot/live/press dab gates on it, revert every fifth-mode UI surface, update the 9 app test files (llr-01, llr-03, llr-04, llr-05)</name>
  <files>
    app/src/components/physic-paint/view/aquarelleAutoColor.ts
    app/src/components/physic-paint/view/aquarelleAutoColor.test.ts
    app/src/components/physic-paint/view/PhysicsPaintAutoColorPanels.tsx
    app/src/components/physic-paint/view/PhysicsPaintAutoColorMenu.tsx
    app/src/components/physic-paint/view/PhysicsPaintAutoColorMenu.test.ts
    app/src/components/physic-paint/view/RightPanelColorModesTab.tsx
    app/src/components/physic-paint/view/RightPanelColorModesTab.test.ts
    app/src/components/physic-paint/view/PhysicsPaintRightPanel.tsx
    app/src/components/physic-paint/view/PhysicsPaintRightPanel.test.ts
    app/src/components/physic-paint/view/PhysicsPaintRightSidebar.test.ts
    app/src/components/sidebar/ForegroundBackgroundSwatch.tsx
    app/src/components/sidebar/ForegroundBackgroundSwatch.test.ts
    app/src/components/physic-paint/view/physicsPaintShortcutsHelp.ts
    app/src/components/physic-paint/view/physicsPaintShortcutsHelp.test.ts
    app/src/components/physic-paint/view/aquarelleRecordState.ts
    app/src/components/physic-paint/view/aquarelleRecordState.photoTipsRecord.test.ts
    app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx
    app/src/components/physic-paint/PhysicsPaintStudio.tsx
    app/src/components/physic-paint/PhysicsPaintStudio.test.ts
  </files>
  <behavior>
    - `AquarelleColorMode` = `'photo' | 'spray' | 'auto' | 'normal'`; `aquarelleColorMode()` precedence `reveal > spray > auto > normal` and NEVER 'dab' — with the dab toggle ON and nothing else ON it returns 'normal' (with auto ON it returns 'auto').
    - `aquarelleDabBrushEnabled` defaults false; `setAquarelleDabBrushEnabled(next)` is a plain compare-then-write: ON leaves reveal / spray / auto untouched and writes no persisted pref; `setAquarelleAutoColorEnabled(true)`, `setAquarellePhotoRevealEnabled(true)`, `setAquarellePhotoSprayEnabled(true)` and `deactivateAquarelleAutoColorForManualPick()` each do NOT clear the dab toggle; dab never persists (`persistAquarelleAutoColor` saved keys still exactly enabled, gridPx, photoRevealOpacity, resamplePx, source — no dab key).
    - Bare R walks the 4-step ring normal → auto → photo → spray → normal (the existing persist count stays: normal→auto persists once, photo→spray persists the auto-OFF once (count 2), spray→normal no persist, the closing normal→auto persists again (count 3)); every R step leaves the dab toggle untouched (dab ON before the ring is still ON after).
    - `aquarelleAccordionIdForColorMode` has exactly the 4 mappings (no 'dab'); `AutoColorAccordionId` = `'color' | 'auto' | 'reveal' | 'spray'`; `AUTO_COLOR_SUB_TAB_LABELS` has 4 labels; `activateAutoColorMode('spray')` → `setAquarellePhotoSprayEnabled(true)` and there is no dab branch.
    - Snapshot gate (`aquarelleRecordState.ts`): dab branch = `aquarelleDabBrushEnabled.value && (colorMode === 'normal' || colorMode === 'auto') && isDabBrushResponseId(selection.brushId, aquarelleActiveTool.value)` under the unchanged outer `aquarelleActiveTool.value !== 'lift'` guard — toggle ON + normal + brush 'bristle-round' with `aquarellePhotoTipsAvailable.value = false` → bag (five fields from `aquarellePhotoTips`); toggle ON + auto (`setAquarelleAutoColorEnabled(true)`) → bag; toggle ON + watercolor tool + 'round' → bag; the values follow `setAquarellePhotoTips`; toggle OFF (normal and auto) → no bag; toggle ON + reveal ON → no bag from dab; toggle ON + spray mode + availability false → no bag; toggle ON + spray mode + surface + availability true → bag (the byte-identical spray branch); cross-family pairs ('brush' + 'round', 'watercolor' + 'bristle-round') → no bag; 'pen' → no bag; Lift → no bag; `buildAquarelleStrokePayload` carries the dab bag; the `() => null` sink twin records `strokeTipColors` = the stroke base colour lowercased, repeated count times.
    - Live gate (`AquarelleCanvasLayer.tsx`): `dabEnabledForSelection` = `aquarelleDabBrushEnabled.value && (colorMode === 'normal' || colorMode === 'auto') && aquarelleActiveTool.value !== 'lift' && isDabBrushResponseId(selection.brushId, aquarelleActiveTool.value)`; `sprayEnabledForSelection` unchanged; `photoTips` binds when `sprayEnabledForSelection || dabEnabledForSelection`; `engine.setPhotoSprayArmed(sprayEnabledForSelection)` UNCHANGED (spray only).
    - Press seam (`PhysicsPaintStudio.tsx`): the dab branch is `aquarelleDabBrushEnabled.peek() && (mode === 'normal' || mode === 'auto') && aquarelleActiveTool.peek() !== 'lift' && isDabBrushResponseId(aquarelleBrushForActiveTool().brushId, aquarelleActiveTool.peek())` → `pushAquarellePhotoTipSource(() => null); return;`; the spray branch stays byte-identical (`mode !== 'spray' || !aquarellePhotoTipsAvailable.peek() || aquarelleActiveTool.peek() === 'lift'` → `pushAquarellePhotoTipSource(null);` then `photoSourceSampler ?? (() => null)`); the handler still never preventDefault / stopPropagation / setPointerCapture.
    - Menu renders FOUR accordions (color, auto, reveal, spray — no `data-accordion="dab"`, no `Paintbrush`); RightPanelColorModesTab has FOUR sub-tabs ['Solid color', 'Auto color', 'Photo reveal', 'Photo spray']; the FG swatch has no 'dab' colorSource / glyph / title; the right-panel glyph chain has no Paintbrush branch; shortcuts help R description is `'Cycle colour mode: normal → Auto color → Photo reveal → Photo spray'`; `PhysicsPaintRightSidebar.test.ts` lucide pin is `"import { GripHorizontal, Image, ImagePlus, SprayCan } from 'lucide-preact'"`.
  </behavior>
  <precondition>
    `git rev-parse --short HEAD` is 07394d1e1 (jsj committed) and `git status --porcelain packages/efx-watercolor/src` is EMPTY — the package side stays as jsj shipped it; do not edit anything under `packages/efx-watercolor/`.
  </precondition>
  <action>
    RED first: extend the app test files (K below) and run `pnpm --dir app exec vitest run src/components/physic-paint/view/aquarelleAutoColor.test.ts src/components/physic-paint/view/PhysicsPaintAutoColorMenu.test.ts src/components/physic-paint/view/RightPanelColorModesTab.test.ts src/components/physic-paint/view/ForegroundBackgroundSwatch.test.ts src/components/physic-paint/view/PhysicsPaintRightPanel.test.ts src/components/physic-paint/view/PhysicsPaintRightSidebar.test.ts src/components/physic-paint/view/physicsPaintShortcutsHelp.test.ts src/components/physic-paint/view/aquarelleRecordState.photoTipsRecord.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts` — the new assertions must FAIL (the four-mode state, the toggle-keyed gates and the reverted UI do not exist yet; note ForegroundBackgroundSwatch.test.ts lives under app/src/components/sidebar/ — use the exact paths from the verify block below).

    Then implement (every edit lands with its test updates in the same task):
    A. `app/src/components/physic-paint/view/aquarelleAutoColor.ts`:
       1. Header comment (L14-30): the FOUR colour modes again (normal → auto → photo → spray); the Dab brush is an independent session-only toggle (`aquarelleDabBrushEnabled`), NOT a colour mode, never persisted, never cleared or set by a colour-mode change (the three gates key on it — quick 261230-llr).
       2. `setAquarelleAutoColorEnabled` (L70-81): remove the dab-clear line (L83: `if (next && aquarelleDabBrushEnabled.peek()) setAquarelleDabBrushEnabled(false);`). `setAquarellePhotoRevealEnabled` (L97-105): remove the dab-clear line (L105). `setAquarellePhotoSprayEnabled` (L115-129): remove the dab-clear line (L126). Leave everything else in these setters (the reveal clear, the auto-OFF + persist, the compare-then-write) byte-identical; adjust their comments so they no longer claim to clear dab.
       3. `aquarelleDabBrushEnabled` block (L136-159): keep `export const aquarelleDabBrushEnabled = signal(false);` (L146); rewrite the setter to the plain compare-then-write `export function setAquarelleDabBrushEnabled(next: boolean): void { if (aquarelleDabBrushEnabled.peek() === next) return; aquarelleDabBrushEnabled.value = next; }` — drop the whole exclusivity `if (next) { … }` block (the reveal/spray clears, the auto-OFF and the `persistAquarelleAutoColor();` at L154); rewrite the doc comment (quick 261230-llr: the Dab brush is an independent, session-only toggle — NOT a colour mode; ON arms the shared five-field photoTips bag on a dab-capable response with the normal pigment; never persisted; never cleared by a colour-mode change; the snapshot, live and press-seam gates key on it).
       4. `AquarelleColorMode` (L170) → `'photo' | 'spray' | 'auto' | 'normal'`; `aquarelleColorMode()` (L171-177): remove `if (aquarelleDabBrushEnabled.peek()) return 'dab';` (L175); precedence reveal > spray > auto > normal; update its comment (L161-168) to four modes.
       5. `AutoColorAccordionId` (L180) → `'color' | 'auto' | 'reveal' | 'spray'`; `aquarelleAccordionIdForColorMode` (L187-200): remove `case 'dab': return 'dab';` (L193-194); update its comment (four modes back).
       6. `cycleAquarelleColorMode` (L215-234): the spray case becomes the terminal step `case 'spray': setAquarellePhotoSprayEnabled(false); return;` (drop `setAquarelleDabBrushEnabled(true); return;` and the `case 'dab'` arm); comment back to the 4-step ring `normal -> Auto color -> photo reveal -> Photo spray -> normal` (the dab toggle is independent and not cycled by R).
       7. `deactivateAquarelleAutoColorForManualPick` (L327-335): remove the dab clear (L332) and its comment; leave the reveal/spray clears, the auto early return and the persist.
       8. Leave `persistAquarelleAutoColor` (L365+) and `hydrateAquarelleAutoColorOnce` UNCHANGED (five keys).
    B. `app/src/components/physic-paint/view/PhysicsPaintAutoColorPanels.tsx`:
       - header comments (L4, L10-18): four colour modes; drop every dab mention.
       - package import (L22-26): drop `isDabBrushResponseId` (keep `isSurfaceBristleResponseId`, `PHOTO_TIPS_COUNT_MAX`, `PHOTO_TIPS_COUNT_MIN`); aquarelleAutoColor import: drop `setAquarelleDabBrushEnabled` (L42).
       - `AUTO_COLOR_SUB_TAB_LABELS` (L56-65): remove the `dab: 'Dab brush'` entry (4 labels).
       - `activateAutoColorMode` (L70-83): drop the final dab else — end the chain with `} else if (id === 'spray') { setAquarellePhotoSprayEnabled(true); }` (no else); update the comment.
       - remove `autoColorDabDisabled` (L103-110) and the whole `DabBrushPanel` component + its comment block (L339-411). Leave `autoColorSprayDisabled` (L88-96) and `PhotoSprayPanel` (L233+) byte-identical.
    C. `app/src/components/physic-paint/view/PhysicsPaintAutoColorMenu.tsx`:
       - header comments (L4-5, L13-18, L27): four accordions; drop the fifth-mode / "spray over dab" phrasing.
       - lucide import (L37): drop `Paintbrush` → `import { ChevronDown, Image, ImagePlus, SprayCan } from 'lucide-preact';`.
       - aquarelleAutoColor import: drop `aquarelleDabBrushEnabled` (L46); panels import: drop `autoColorDabDisabled` (L55) and `DabBrushPanel` (L58).
       - void reads (L85-88): remove `void aquarelleDabBrushEnabled.value;` (L88); fix the comment count.
       - remove the whole dab accordion block (L272-299, `<div class="physics-paint-auto-color-accordion" data-accordion="dab" …>` through its closing `</div>`).
    D. `app/src/components/physic-paint/view/RightPanelColorModesTab.tsx`:
       - header comments (L6, L13, L20-21): four sub-tabs; drop the dab-gate mention.
       - imports: drop `autoColorDabDisabled` (L28), `DabBrushPanel` (L31), `aquarelleDabBrushEnabled` (L39).
       - `COLOR_MODE_TAB_IDS` (L45) → `['color', 'auto', 'reveal', 'spray']`.
       - remove `void aquarelleDabBrushEnabled.value;` (L78); adjust the comment.
       - tab disabled ternary (L101-107) → `disabled={id === 'spray' ? autoColorSprayDisabled(disabled) : disabled}`.
       - panel chain (L133-148): the final else becomes the PhotoSprayPanel branch (drop the `DabBrushPanel` branch; `active === 'spray'` is the last branch).
    E. `app/src/components/physic-paint/view/PhysicsPaintRightPanel.tsx`:
       - lucide import (L3): drop `Paintbrush` → `import { GripHorizontal, Image, ImagePlus, SprayCan } from 'lucide-preact';`.
       - aquarelleAutoColor import (L42): drop `aquarelleDabBrushEnabled`; remove `void aquarelleDabBrushEnabled.value;` (L283).
       - glyph chain (L496-500): remove the `) : colorModeId === 'dab' ? (<Paintbrush size={14} color="#f472b6" aria-hidden="true" />)` branch (reveal keeps the SprayCan fallback).
    F. `app/src/components/sidebar/ForegroundBackgroundSwatch.tsx`:
       - lucide import (L3): drop `Paintbrush` → `import {Image, ImagePlus, SprayCan} from 'lucide-preact';`; aquarelleAutoColor import (L9): drop `aquarelleDabBrushEnabled`.
       - remove `const dabBrush = aquarelleDabBrushEnabled.value;` (L75).
       - `colorSource` type back to `'manual' | 'canvas' | 'photo' | 'reveal' | 'spray'` and the ternary drops the `: dabBrush ? 'dab'` step (L81-82).
       - `sourceIcon` (L121-122): drop the dab branch; title chain (L182-183): drop the `colorSource === 'dab'` title.
       - comments (L35-37, L202): four modes / four-accordion wording.
    G. `app/src/components/physic-paint/view/physicsPaintShortcutsHelp.ts`: R entry (L60) → `{keys: 'R', description: 'Cycle colour mode: normal → Auto color → Photo reveal → Photo spray'},`; comment (L55-58) → the four colour modes.
    H. `app/src/components/physic-paint/view/aquarelleRecordState.ts`:
       - aquarelleAutoColor import (L79): add `aquarelleDabBrushEnabled` → `import { aquarelleColorMode, aquarelleDabBrushEnabled, aquarellePhotoRevealEnabled } from './aquarelleAutoColor';`.
       - doc comment (L408-415): the dab gate is a separate session-only toggle (not a colour mode); the spray gate is unchanged.
       - snapshot gate (L2013-2037): replace the dab clause `(colorMode === 'dab' && isDabBrushResponseId(selection.brushId, aquarelleActiveTool.value))` (L2028-2029) with `(aquarelleDabBrushEnabled.value && (colorMode === 'normal' || colorMode === 'auto') && isDabBrushResponseId(selection.brushId, aquarelleActiveTool.value))`; keep the outer `aquarelleActiveTool.value !== 'lift'` guard, the spray clause byte-identical, and the payload spreads (L2038, L2077) untouched; update the comment (L2018-2021).
    I. `app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx`:
       - aquarelleAutoColor import (L92): add `aquarelleDabBrushEnabled` → `import { aquarelleColorMode, aquarelleDabBrushEnabled, aquarellePhotoRevealEnabled, aquarellePhotoRevealOpacity, aquarellePhotoSprayEnabled } from '../view/aquarelleAutoColor';`.
       - `dabEnabledForSelection` (L513-515) → `const dabEnabledForSelection = aquarelleDabBrushEnabled.value && (colorMode === 'normal' || colorMode === 'auto') && aquarelleActiveTool.value !== 'lift' && isDabBrushResponseId(selection.brushId, aquarelleActiveTool.value);`; keep `sprayEnabledForSelection` (L509-512) byte-identical; the `photoTips: sprayEnabledForSelection || dabEnabledForSelection ? { … } : undefined` ternary (L552-560) is unchanged; `engine.setPhotoSprayArmed(sprayEnabledForSelection);` (L566) is UNCHANGED; rewrite the comments (L504-507, L546-551, L562-565) for the toggle gate.
    J. `app/src/components/physic-paint/PhysicsPaintStudio.tsx`:
       - aquarelleRecordState import (L113): add `aquarelleBrushForActiveTool` → `import { aquarelleActiveTool, aquarelleBrushForActiveTool, selectAquarellePaintTool } from './view/aquarelleRecordState';`.
       - aquarelleAutoColor import (L121): add `aquarelleDabBrushEnabled`.
       - '@efxlab/efx-watercolor' import (L408): add `isDabBrushResponseId`.
       - `handleAquarellePhotoTipsPress` (L3217-3233): the dab branch becomes `if (aquarelleDabBrushEnabled.peek() && (mode === 'normal' || mode === 'auto') && aquarelleActiveTool.peek() !== 'lift' && isDabBrushResponseId(aquarelleBrushForActiveTool().brushId, aquarelleActiveTool.peek())) { pushAquarellePhotoTipSource(() => null); return; }`; the spray branch stays byte-identical (`if (mode !== 'spray' || !aquarellePhotoTipsAvailable.peek() || aquarelleActiveTool.peek() === 'lift') { pushAquarellePhotoTipSource(null); return; }` then `const { photoSourceSampler } = buildAquarellePickSource(); pushAquarellePhotoTipSource(photoSourceSampler ?? (() => null));`); update the comment above the handler (quick 261230-llr: the dab branch is gated by the independent toggle in normal/auto mode and the response predicate — the null-returning source + record option (a) unchanged); no preventDefault / stopPropagation / setPointerCapture; the memo dep list stays `[buildAquarellePickSource]`.
    K. App test updates (same task; written RED first):
       - `app/src/components/physic-paint/view/aquarelleAutoColor.test.ts`: imports keep `aquarelleDabBrushEnabled` (L30) / `setAquarelleDabBrushEnabled` (L44); beforeEach (L50-63): the dab guard (L56-58) becomes the plain `setAquarelleDabBrushEnabled(false)`; rewrite the cycle test (L339-393) as the 4-step ring `normal -> auto -> photo -> spray -> normal` keeping the persist count 2 during the ring and the closing normal→auto persist 3, and assert the dab toggle is untouched by every R step (set dab ON, walk the ring, still ON); accordion map test (L548-559): the 4 mappings only — drop `expect(map('dab')).toBe('dab')`, rename; rewrite the jsj describe (L759-858) to the toggle model: defaults false + compare-then-write (keep the compare-then-write it); `setAquarelleDabBrushEnabled(true)` leaves reveal/spray/auto untouched and writes no persisted pref; `setAquarelleAutoColorEnabled(true)`, `setAquarellePhotoRevealEnabled(true)`, `setAquarellePhotoSprayEnabled(true)` and `deactivateAquarelleAutoColorForManualPick()` each do NOT clear dab; `aquarelleColorMode()` returns one of the four values while dab is ON (`normal` with nothing else, `auto` with auto ON — never 'dab'); the five-keys persist test stays and a sibling asserts `setAquarelleDabBrushEnabled(true); persistAquarelleAutoColor();` saves the same five keys with no dab key.
       - `app/src/components/physic-paint/view/PhysicsPaintAutoColorMenu.test.ts`: header (L12-13) → four accordions; imports: drop `Paintbrush` from the lucide import (L24), `DabBrushPanel` (L64), `aquarelleDabBrushEnabled` (L78), `setAquarelleDabBrushEnabled` (L88); `PANEL_COMPONENTS` (L108) drop `DabBrushPanel`; `ACCORDION_IDS` (L153) → `['color', 'auto', 'reveal', 'spray']`; the dab guard (L241-242) → plain `setAquarelleDabBrushEnabled(false)` or drop; the five-accordion test (L272-345) → four roots in order color/auto/reveal/spray, drop the `summaryLabelOf(nodes, 'dab')` (L312) and the dabIcon block (L338-342); the disabled test (L534-547): `menuButtons.length` 12 → 11 ('four summaries + three sizes + two sources + two Default resets'); the five-roots test (L834-850) → `toHaveLength(4)`; the source pin loop (L983) → the 4 literals; COMBINED_SOURCE pins (L1004-1008): remove `'Dab brush'`, `'setAquarelleDabBrushEnabled(true)'`, `'autoColorDabDisabled'`, `'ariaLabel="Dab brush dabs"'`, `'ariaLabel="Dab brush opacity jitter"'`; delete the jsj describe (L1458-1672) entirely; re-run the studioBar test (L1429-1456) and adjust its count only if it disagrees (the labels list is unchanged).
       - `app/src/components/physic-paint/view/RightPanelColorModesTab.test.ts`: header (L7) → four sub-tabs; imports: drop `DabBrushPanel` (L49), `setAquarelleDabBrushEnabled` (L62) and `aquarelleDabBrushEnabled` if imported; `PANEL_TYPES` drop `DabBrushPanel`; `TAB_IDS` / `TAB_LABELS` (L93-94) → 4 ids / 4 labels ('Solid color', 'Auto color', 'Photo reveal', 'Photo spray'); the beforeEach dab guard (L153-154) → plain `setAquarelleDabBrushEnabled(false)` or drop; the five-tabs test (L169) → 'four labelled tabs'; remove the fifth-mode block (L247-254); in the disabled section (L368-402): the enabled loop (L372) covers `['color', 'auto', 'reveal']`, rename 'all five tabs' → 'all four tabs', delete the dab gate block (L376-402); the `for (const id of TAB_IDS)` loop (L430) stays.
       - `app/src/components/sidebar/ForegroundBackgroundSwatch.test.ts`: imports drop `aquarelleDabBrushEnabled` (L61) and `setAquarelleDabBrushEnabled` (L67); drop `FG_TITLE_DAB` (L104); beforeEach dab guard (L158-159) → plain `setAquarelleDabBrushEnabled(false)` or drop; delete the dab test (L246-265); the precedence test (L267-283) → reveal > spray > auto (drop dab).
       - `app/src/components/physic-paint/view/PhysicsPaintRightPanel.test.ts`: imports drop `setAquarelleDabBrushEnabled` (L35); lucide mock (L157): remove `Paintbrush: Icon`; afterEach/reset guards (L1269-1270) and the setup line (L1279): drop the dab setter; test name (L1274) → 'reads Color by default and follows Auto color / Photo reveal / Photo spray'; delete the dab glyph block (L1315-1324).
       - `app/src/components/physic-paint/view/PhysicsPaintRightSidebar.test.ts` (L176-180): update the comment (the top-pane Color tab glyphs are Image, ImagePlus, SprayCan again) and the lucide pin → `"import { GripHorizontal, Image, ImagePlus, SprayCan } from 'lucide-preact'"`.
       - `app/src/components/physic-paint/view/physicsPaintShortcutsHelp.test.ts` (L114): expect description `'Cycle colour mode: normal → Auto color → Photo reveal → Photo spray'` (4 steps).
       - `app/src/components/physic-paint/view/aquarelleRecordState.photoTipsRecord.test.ts`: header (L17-19) → toggle model; imports (L33-41): keep `setAquarelleDabBrushEnabled`, add `aquarelleDabBrushEnabled` if needed; beforeEach (L143-164): the dab guard (L151-152) → plain `setAquarelleDabBrushEnabled(false)`; rewrite the jsj describe (L585-711) as the toggle-gate matrix (toggle ON + normal + brush 'bristle-round' + availability FALSE → bag; toggle ON + auto → bag; toggle ON + watercolor tool + 'round' → bag; follows `setAquarellePhotoTips`; toggle OFF in normal/auto → no bag; toggle ON + reveal → no bag from dab; toggle ON + spray + availability false → no bag; toggle ON + spray + surface + availability true → bag; cross pairs → no bag; 'pen' → no bag; Lift → no bag; `buildAquarelleStrokePayload` carries the dab bag); the `() => null` sink twin test (L685-710) stays (mechanism unchanged).
       - `app/src/components/physic-paint/PhysicsPaintStudio.test.ts` (L10924-10973): update the handler slice pins to the new body — keep `const mode = aquarelleColorMode();`; replace the `"mode === 'dab' && aquarelleActiveTool.peek() !== 'lift'"` pin with pins on `'aquarelleDabBrushEnabled.peek() &&'`, `"(mode === 'normal' || mode === 'auto') &&"` and `'isDabBrushResponseId(aquarelleBrushForActiveTool().brushId, aquarelleActiveTool.peek())'`; keep `pushAquarellePhotoTipSource(() => null);`, the spray guard pins (`"mode !== 'spray' ||"`, `'!aquarellePhotoTipsAvailable.peek() ||'`, `"aquarelleActiveTool.peek() === 'lift'"`), `pushAquarellePhotoTipSource(null);`, `pushAquarellePhotoTipSource(photoSourceSampler ?? (() => null));` and the no-preventDefault set; the photo-free source pin (L10905-10922) stays untouched (still valid).

    Run the task verify.
  </action>
  <verify>
    <automated>pnpm --dir app exec vitest run src/components/physic-paint/view/aquarelleAutoColor.test.ts src/components/physic-paint/view/PhysicsPaintAutoColorMenu.test.ts src/components/physic-paint/view/RightPanelColorModesTab.test.ts src/components/physic-paint/view/PhysicsPaintRightPanel.test.ts src/components/physic-paint/view/PhysicsPaintRightSidebar.test.ts src/components/sidebar/ForegroundBackgroundSwatch.test.ts src/components/physic-paint/view/physicsPaintShortcutsHelp.test.ts src/components/physic-paint/view/aquarelleRecordState.photoTipsRecord.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts && pnpm --dir app exec tsc --noEmit</automated>
  </verify>
  <done>
    Four colour modes are restored in state and on every UI surface (4 accordions, 4 sub-tabs, no dab FG cue/glyph, 4-step R help, lucide imports without Paintbrush); `aquarelleDabBrushEnabled` / `setAquarelleDabBrushEnabled` are a plain independent session-only toggle (nothing clears it, it clears nothing, never persisted); the snapshot, live and press-seam dab gates key on the toggle in normal or auto mode, the spray gates are byte-identical and `engine.setPhotoSprayArmed(sprayEnabledForSelection)` is unchanged; `packages/efx-watercolor/src` is untouched; the 9 test files pass and tsc --noEmit is clean.
  </done>
</task>

<task type="auto" tdd="true">
  <name>Task 2: Paint-tab "Dab brush" group in AquarelleGlobalsPanel — one toggle switch + the five shared photo-tips sliders, with render tests (llr-02, llr-05)</name>
  <files>
    app/src/components/physic-paint/view/AquarelleGlobalsPanel.tsx
    app/src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts
  </files>
  <behavior>
    - RED first: add the describe `quick 261230-llr — the Paint-tab Dab brush group` in `app/src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts` and watch the group assertions fail before the component change.
    - Hidden on the default panel context (tool 'brush', `aquarelleSelectedTipId.value = null` → `isDabBrushResponseId('', 'brush') === false`): no `aquarelle-param-group-dabBrush` wrapper and no 'Dab brush' text.
    - Visible with tool 'brush' + tip 'bristle-round': a `<div data-testid="aquarelle-param-group-dabBrush">` containing `<RuleSectionHeader text="Dab brush" />`, one GlobalSwitch `testId="aquarelle-dab-brush-toggle"` label 'Dab brush' with role="switch" and aria-checked 'false' while OFF, then five slider rows in order Dabs / Spread / Size jitter / Rotation jitter / Opacity jitter, all disabled while OFF.
    - Clicking the switch calls `setAquarelleDabBrushEnabled` (`aquarelleDabBrushEnabled.value === true` after the click; a re-render shows aria-checked 'true'); toggling preserves other modes (with `setAquarellePhotoSprayEnabled(true)` set, the click leaves spray ON) and writes no persisted pref.
    - With the toggle ON the five sliders are enabled; each onChange writes the shared `aquarellePhotoTips` state: Dabs 7 → count 7; Spread 25 → spread 0.25; Size jitter 60 → sizeJitter 0.6; Rotation jitter 30 → rotationJitter 0.3; Opacity jitter 80 → opacityJitter 0.8; the rendered readouts echo the state (defaults: Dabs 5, Spread 50, Size jitter 40, Rotation jitter 100, Opacity jitter 100; Dabs min PHOTO_TIPS_COUNT_MIN = 2, max PHOTO_TIPS_COUNT_MAX = 8).
    - Visibility matrix: visible on tool 'watercolor' + tip 'round'; hidden on the cross pairs ('brush' + 'round', 'watercolor' + 'bristle-round'), on 'pen' for both tools, on the lift tool, and on the water and blender tools.
    - No photo requirement: the group renders with the default `aquarellePhotoTipsAvailable.value === false` (the panel test never sets availability); the component never reads photo availability for the dab group.
  </behavior>
  <action>
    RED first: add the new describe `quick 261230-llr — the Paint-tab Dab brush group` in `app/src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts` and run `pnpm --dir app exec vitest run src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts` — the group assertions must FAIL (the group does not exist yet).

    Then implement:
    A. `app/src/components/physic-paint/view/AquarelleGlobalsPanel.tsx`:
       1. Imports: add the package import `import { isDabBrushResponseId, PHOTO_TIPS_COUNT_MAX, PHOTO_TIPS_COUNT_MIN } from '@efxlab/efx-watercolor';` (the file currently has no '@efxlab/efx-watercolor' import); add `aquarelleBrushForActiveTool`, `aquarellePhotoTips` and `setAquarellePhotoTips` to the './aquarelleRecordState' import (L68-90); add `import { aquarelleDabBrushEnabled, setAquarelleDabBrushEnabled } from './aquarelleAutoColor';`.
       2. Render-body narrow reads (efx-preact-reactivity rule 5), beside `const wetAvailable = aquarelleHasWetPaint.value;` (L188): `const dabBrushOn = aquarelleDabBrushEnabled.value;`, `const dabPhotoTips = aquarellePhotoTips.value;`, `const dabBrushVisible = activeTool !== 'lift' && isDabBrushResponseId(aquarelleBrushForActiveTool().brushId, activeTool);` (`aquarelleBrushForActiveTool()` reads `aquarelleSelectedTipId.value ?? ''` internally and returns `{ brushId, … }`).
       3. Between the Grain block (L607-614, the `activeTool !== 'blender'` Grain GlobalSlider) and `{groups.map((group) => (` (L616) insert the group, in the fu7 Photo tips group idiom (the retired group is recoverable with `git show a73f5f62f^:app/src/components/physic-paint/view/AquarelleGlobalsPanel.tsx` — copy its GlobalSwitch + GlobalSlider prop shape, onChange only, Math.round(...*100) scaling, keyword comment):
          - `{dabBrushVisible ? (` … `<div data-testid="aquarelle-param-group-dabBrush">`
          - `<RuleSectionHeader text="Dab brush" />`
          - `<GlobalSwitch label="Dab brush" testId="aquarelle-dab-brush-toggle" checked={dabBrushOn} onChange={(next) => setAquarelleDabBrushEnabled(next)} />`
          - five `<GlobalSlider>` rows, each `disabled={!dabBrushOn}`:
            - `label="Dabs"` `value={dabPhotoTips.count}` `min={PHOTO_TIPS_COUNT_MIN}` `max={PHOTO_TIPS_COUNT_MAX}` `onChange={(value) => setAquarellePhotoTips({ count: value })}`
            - `label="Spread"` `value={Math.round(dabPhotoTips.spread * 100)}` `min={0}` `max={100}` `onChange={(value) => setAquarellePhotoTips({ spread: value / 100 })}`
            - `label="Size jitter"` `value={Math.round(dabPhotoTips.sizeJitter * 100)}` `min={0}` `max={100}` `onChange={(value) => setAquarellePhotoTips({ sizeJitter: value / 100 })}`
            - `label="Rotation jitter"` `value={Math.round(dabPhotoTips.rotationJitter * 100)}` `min={0}` `max={100}` `onChange={(value) => setAquarellePhotoTips({ rotationJitter: value / 100 })}`
            - `label="Opacity jitter"` `value={Math.round(dabPhotoTips.opacityJitter * 100)}` `min={0}` `max={100}` `onChange={(value) => setAquarellePhotoTips({ opacityJitter: value / 100 })}`
          - close `</div>) : null}` with a short keyword comment (quick 261230-llr: the independent Dab brush toggle + the shared five-field photoTips sliders; no photo requirement — record option (a) with the null tip source).
       4. Do NOT read `aquarellePhotoTipsAvailable` (no photo requirement — PhysicsPaintStudio.test.ts L10905-10922 pins the panel photo-free for dab). Do NOT touch the GlobalSlider/GlobalSwitch definitions, the Grain block, the groups map, or `<AquarelleUserResponseDialog />`.
    B. `app/src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts`:
       - imports: add `aquarelleDabBrushEnabled, setAquarelleDabBrushEnabled` from './aquarelleAutoColor'; the beforeEach (L357-395) resets the toggle: `setAquarelleDabBrushEnabled(false)` (the `aquarellePhotoTips` reset already exists at L384-390).
       - new describe `quick 261230-llr — the Paint-tab Dab brush group` using the existing helpers (renderPanel L187, findTestId L400, collectLabels L191, collectOrderedLabels L211, textContent L158, renderedSliders L1602) covering every behavior bullet above: hidden on the default context (brush + null tip); visible on brush + 'bristle-round' with the header text 'Dab brush'; the switch `aquarelle-dab-brush-toggle` role="switch" aria-checked 'false' while OFF; the five rows in order Dabs / Spread / Size jitter / Rotation jitter / Opacity jitter all disabled while OFF; clicking the switch sets `aquarelleDabBrushEnabled.value === true` and leaves reveal/spray/auto untouched (set `setAquarellePhotoSprayEnabled(true)` first → spray stays ON, no persisted save); sliders enabled when ON and each onChange writes the shared `aquarellePhotoTips` (the five target values); the readouts echo the defaults (5 / 50 / 40 / 100 / 100); the visibility matrix (watercolor + 'round' visible; cross pairs hidden; 'pen' hidden on both tools; lift hidden; water/blender hidden); visible with `aquarellePhotoTipsAvailable.value === false`.
       - Re-run the whole file — the existing suites must stay green (the default fixture brush + null tip keeps the group hidden).
    Run the task verify.
  </action>
  <verify>
    <automated>pnpm --dir app exec vitest run src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts && pnpm --dir app exec tsc --noEmit</automated>
  </verify>
  <done>
    The Paint tab shows a 'Dab brush' group (RuleSectionHeader + one switch `aquarelle-dab-brush-toggle` + the five shared photo-tips sliders Dabs / Spread / Size jitter / Rotation jitter / Opacity jitter, disabled while OFF) when the active tool is not lift and the active brush is a dab-capable response (8 Medium surface responses or 11 watercolor responses), with no photo requirement; the wrapper is `data-testid="aquarelle-param-group-dabBrush"`; the panel test's new describe and every existing test pass and tsc --noEmit is clean.
  </done>
</task>

<task type="auto">
  <name>Task 3: Skill docs to the independent-toggle model, the full gate chain, the photo-tips probe and the llr SUMMARY (llr-06)</name>
  <files>
    .claude/skills/efx-paint-solid-bristle/references/photo-tips.md
    .claude/skills/efx-paint-solid-bristle/SKILL.md
    .claude/skills/efx-paint-auto-color/SKILL.md
    .claude/skills/efx-studio-paint/SKILL.md
    .planning/quick/261230-llr-fix-dab-brush-after-live-uat-make-dab-br/261230-llr-SUMMARY.md
  </files>
  <action>
    A. `.claude/skills/efx-paint-solid-bristle/references/photo-tips.md`: rewrite the Dab brush section (and the colour-mode / accordion paragraphs near the top and the seams table) to the independent-toggle model: FOUR colour modes restored (Solid color | Auto color | Photo reveal | Photo spray; precedence reveal > spray > auto > normal; R 4-step cycle normal → Auto color → Photo reveal → Photo spray → normal); the Dab brush is a session-only independent toggle `aquarelleDabBrushEnabled` (plain compare-then-write, never persisted, never cleared or set by a colour-mode switch; `persistAquarelleAutoColor` keeps its five keys); the gate = `aquarelleDabBrushEnabled && (colorMode === 'normal' || colorMode === 'auto') && isDabBrushResponseId(brushId, activeTool)` (not Lift; Medium tool + the 8 surface responses OR Watercolor tool + the 11 watercolor responses; Pen 1B / Blend / Water / Lift out); the three seams — snapshot `aquarelleRecordState.ts` (records the shared five-field `photoTips` bag, no photo requirement), live `AquarelleCanvasLayer.tsx` (`photoTips` when spray || dab; `setPhotoSprayArmed(sprayEnabledForSelection)` spray-only unchanged), press `PhysicsPaintStudio.tsx` (`() => null` tip source, record option (a) unchanged — every tip records the base colour); the Paint-tab 'Dab brush' group `aquarelle-param-group-dabBrush` (RuleSectionHeader + one GlobalSwitch `aquarelle-dab-brush-toggle` + five GlobalSliders bound to the shared `aquarellePhotoTips`: Dabs / Spread / Size jitter / Rotation jitter / Opacity jitter, disabled while OFF, no photo requirement); package side unchanged from jsj (predicates, Engine deposit scale, spray marker). Drop the fifth-mode paragraphs (five modes, fifth accordion, fifth sub-tab, `autoColorDabDisabled`, the 'dab' FG source, the five-step R cycle, DabBrushPanel).
    B. `.claude/skills/efx-paint-solid-bristle/SKILL.md`: update the description keywords and index row — drop DabBrushPanel / autoColorDabDisabled / Paintbrush / five-accordion; name the Paint-tab Dab brush toggle (`aquarelle-param-group-dabBrush`, `aquarelle-dab-brush-toggle`, `aquarelleDabBrushEnabled`, four colour modes restored, photo-tips.md reference).
    C. `.claude/skills/efx-paint-auto-color/SKILL.md`: update the colour-modes section to the four modes + independent dab toggle (state: `aquarelleDabBrushEnabled` never persisted; four-mode `aquarelleColorMode()`; R 4-step; the gate in normal|auto; the three seams; the Paint-tab group; the record gate no photo; the FG thumb / sub-tab / accordion reverts — no 'dab' colour mode); drop the fifth accordion / sub-tab / `autoColorDabDisabled` / 'dab' FG cue text.
    D. `.claude/skills/efx-studio-paint/SKILL.md`: update the router keywords (Dab brush = independent Paint-tab toggle beside the four colour modes; aquarelleDabBrushEnabled; aquarelle-dab-brush-toggle; isDabBrushResponseId; the shared photo tips state; drop the fifth-mode routing).
    E. Full gate chain from the repo root, in order: `pnpm --dir packages/efx-watercolor run build`, `pnpm --dir packages/efx-watercolor run check`, `pnpm --dir packages/efx-watercolor exec vitest run`; then `pnpm --dir app exec tsc --noEmit`, `pnpm --dir app exec vitest run` (expected green except the tolerated pre-existing failures: `src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts` (x8), `src/lib/projectIoFailureDialog.test.ts`, `src/components/physic-paint/view/PhysicsPaintLoopClipRail.test.ts`, flaky `physicPaintBridge.test.ts` 20 s timeout — fix any NEW failure in a file this plan touched; do not touch unrelated failures); then the photo-tips probe: `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate photo-tips --scenario photo-tips` followed by `node packages/efx-watercolor/probe/medium-engine/compare.mjs photo-tips` (must be clean); then `git status --porcelain packages/efx-watercolor/probe/medium-engine/baselines` — the output must be EMPTY (every baseline unchanged; do NOT edit `probe/ink-parity/probe.bundle.js`); also confirm `git status --porcelain packages/efx-watercolor/src` is EMPTY (llr must not touch the package sources — jsj is committed at HEAD 07394d1e1).
    F. Write `.planning/quick/261230-llr-fix-dab-brush-after-live-uat-make-dab-br/261230-llr-SUMMARY.md` in English: status, requirements llr-01..llr-06 with evidence for each, the files modified, the gate results verbatim (package build/check/vitest, app tsc/vitest, the probe run + compare, the baselines git status), the decisions (four colour modes restored; the independent session-only toggle; the toggle gate normal|auto at the three seams; the Paint-tab Dab brush group; record option (a) unchanged; the UI reverts; package side untouched), and an "Artist live-UAT — PENDING" section with the acceptance rows, each marked PENDING (automated-ready until the artist's live check):
    - 1 | Medium tool + a surface response: the Paint tab shows the "Dab brush" group (switch + Dabs / Spread / Size jitter / Rotation jitter / Opacity jitter); Solid color chosen, toggle ON | painting scatters `count` tips per dab in the normal palette colour — the artist's exact complaint fixed
    - 2 | Watercolor tool + a watercolor response, toggle ON | painting scatters `count` tips per dab in the normal palette colour (the watercolor look)
    - 3 | Toggle OFF (Solid color) | the shipped single-tip brush — unchanged
    - 4 | Toggle ON on a key with no photo placement | works — no photo required
    - 5 | Adjust each slider (Dabs 2..8; Spread; Size jitter; Rotation jitter; Opacity jitter) | the stroke changes accordingly
    - 6 | The four colour modes stay Solid color / Auto color / Photo reveal / Photo spray; toggling the Dab brush does not change the colour mode and a colour-mode pick does not turn the toggle off; the toggle works with Solid color and Auto color | choose colour with Solid color then toggle Dab brush ON — the spec ask
    - 7 | Bare R | cycles normal → Auto color → Photo reveal → Photo spray → normal (4 steps); the toggle is not touched
    - 8 | Cmd + paint on a dab-brush stroke (Medium) | a dab stroke, NOT a photo print
    - 9 | Undo / redo, leave-reopen, Play Script bake | the dab stroke replays identically — live = committed
    - 10 | Photo spray (photo placement, spray mode) | today's photo-colour tips, byte-identical
    - 11 | Toggle OFF afterwards, another stroke / tool | unchanged — every existing record and baseline byte-identical
    - 12 | Pen 1B / Blend / Water / Lift | no Dab brush group, no dab record — out
    Then run `git status` and report the changed files (do not commit unless the orchestrator asks).
  </action>
  <verify>
    <automated>pnpm --dir packages/efx-watercolor run build && pnpm --dir packages/efx-watercolor run check && pnpm --dir packages/efx-watercolor exec vitest run && pnpm --dir app exec tsc --noEmit && pnpm --dir app exec vitest run && node packages/efx-watercolor/probe/medium-engine/run.mjs --gate photo-tips --scenario photo-tips && node packages/efx-watercolor/probe/medium-engine/compare.mjs photo-tips && test -z "$(git status --porcelain packages/efx-watercolor/probe/medium-engine/baselines)"</automated>
  </verify>
  <done>
    The four skill docs describe the independent-toggle model (photo-tips.md: four colour modes restored, the toggle gate, the Paint-tab group, the option (a) record, package unchanged); the package build/check/vitest run, app tsc and the full app vitest run are green except the tolerated pre-existing failures; the photo-tips probe scenario runs and compares clean with `git status --porcelain packages/efx-watercolor/probe/medium-engine/baselines` empty and `packages/efx-watercolor/src` untouched; `261230-llr-SUMMARY.md` exists with llr-01..llr-06 evidence and the acceptance rows verbatim marked PENDING.
  </done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| colour-mode setters ↔ dab toggle | the four mode setters and `deactivateAquarelleAutoColorForManualPick` must no longer clear the toggle; the toggle setter must not clear the modes — independence is the law (the artist's UAT rejection) |
| toggle → three dab gates | snapshot (`aquarelleRecordState`), live binding (`AquarelleCanvasLayer.applyLiveConfig`) and the press seam (`PhysicsPaintStudio.handleAquarellePhotoTipsPress`) read the same toggle + `isDabBrushResponseId` predicate; the spray gates stay byte-identical |
| Paint-tab switch → shared photoTips bag | the group writes the shared `aquarellePhotoTips` state only (no persisted pref); the dab path records via the unchanged `() => null` option (a) |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-261230-llr-01 | Tampering | dab toggle independence (`aquarelleAutoColor.ts` setters) | medium | mitigate | Plain compare-then-write toggle; no setter clears it (the dab lines in the three mode setters and `deactivateAquarelleAutoColorForManualPick` are removed); the toggle setter clears nothing; never persisted (the five persist keys stay pinned); pinned by the aquarelleAutoColor.test.ts independence its |
| T-261230-llr-02 | Tampering | three dab gates keyed on the toggle (`aquarelleRecordState.ts` snapshot, `AquarelleCanvasLayer.tsx` live, `PhysicsPaintStudio.tsx` press seam) | medium | mitigate | All three read `aquarelleDabBrushEnabled` + `(normal or auto)` + the same `isDabBrushResponseId(brushId, tool)` predicate, not Lift; the spray branches stay byte-identical and `engine.setPhotoSprayArmed(sprayEnabledForSelection)` is unchanged; pinned by the photoTipsRecord.test.ts matrix, the PhysicsPaintStudio.test.ts handler pins and the layer gate; package side untouched |
| T-261230-llr-03 | Tampering | residual fifth-mode surface (`'dab'` colour mode remnants) | low | mitigate | Every UI surface reverted (menu 4 accordions, 4 sub-tabs, FG swatch no dab source, right-panel glyph chain, shortcuts help 4-step); `AquarelleColorMode` union back to 4; source-pin loops updated to the 4 literals; `tsc --noEmit` with noUnusedLocals catches dead dab imports |
| T-261230-llr-SC | Tampering | npm/pip/cargo installs | high | mitigate | No new dependency and no install task in this plan — `package.json`, lockfiles and `Cargo.toml` are untouched; the package-legitimacy gate is not triggered; no edit inside `packages/efx-watercolor/src` |
</threat_model>

<verification>
- `pnpm --dir app exec vitest run src/components/physic-paint/view/aquarelleAutoColor.test.ts src/components/physic-paint/view/PhysicsPaintAutoColorMenu.test.ts src/components/physic-paint/view/RightPanelColorModesTab.test.ts src/components/physic-paint/view/PhysicsPaintRightPanel.test.ts src/components/physic-paint/view/PhysicsPaintRightSidebar.test.ts src/components/sidebar/ForegroundBackgroundSwatch.test.ts src/components/physic-paint/view/physicsPaintShortcutsHelp.test.ts src/components/physic-paint/view/aquarelleRecordState.photoTipsRecord.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts` — green.
- `pnpm --dir app exec vitest run src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts` — green (the new dab-group describe + every existing suite).
- `pnpm --dir app exec tsc --noEmit` — clean.
- `pnpm --dir packages/efx-watercolor run build && pnpm --dir packages/efx-watercolor run check && pnpm --dir packages/efx-watercolor exec vitest run` — green (package untouched, jsj's suite still passes).
- `pnpm --dir app exec vitest run` — green except the tolerated pre-existing failures (`src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts` x8, `src/lib/projectIoFailureDialog.test.ts`, `src/components/physic-paint/view/PhysicsPaintLoopClipRail.test.ts`, flaky `physicPaintBridge.test.ts`).
- `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate photo-tips --scenario photo-tips && node packages/efx-watercolor/probe/medium-engine/compare.mjs photo-tips` — clean; `git status --porcelain packages/efx-watercolor/probe/medium-engine/baselines` empty.
- `git status --porcelain packages/efx-watercolor/src` — empty (llr must not touch the package sources).
- `grep -n "aquarelleDabBrushEnabled\|aquarelle-dab-brush-toggle\|aquarelle-param-group-dabBrush" app/src/components/physic-paint/view/aquarelleAutoColor.ts app/src/components/physic-paint/view/AquarelleGlobalsPanel.tsx app/src/components/physic-paint/view/aquarelleRecordState.ts app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx app/src/components/physic-paint/PhysicsPaintStudio.tsx` — the toggle definition, the three gates and the Paint-tab group present.
- `grep -n "DabBrushPanel\|autoColorDabDisabled\|data-accordion=\"dab\"\|'dab'" app/src/components/physic-paint/view/PhysicsPaintAutoColorMenu.tsx app/src/components/physic-paint/view/PhysicsPaintAutoColorPanels.tsx app/src/components/physic-paint/view/RightPanelColorModesTab.tsx app/src/components/physic-paint/view/PhysicsPaintRightPanel.tsx app/src/components/sidebar/ForegroundBackgroundSwatch.tsx` — no hits (the fifth mode is gone from every UI surface).
- Live UAT (artist, screenshots — no automated UI test): the acceptance rows 1–12 in the SUMMARY (toggle visible in the Paint tab on Medium and Watercolor; Solid color + toggle ON works — the artist's exact complaint; the five sliders; four colour modes; R 4-step; toggle independent of colour modes; OFF = shipped brush untouched; Cmd+paint not a photo print; undo/redo and Play Script replay identical; Photo spray byte-identical; Pen 1B/Blend/Water/Lift out).
</verification>

<success_criteria>
- llr-01: `AquarelleColorMode` = 'photo' | 'spray' | 'auto' | 'normal'; `aquarelleColorMode()` precedence reveal > spray > auto > normal; `cycleAquarelleColorMode` 4-step ring (normal → auto → photo → spray → normal); `AutoColorAccordionId` 4 ids; `aquarelleAccordionIdForColorMode` 4 mappings; `aquarelleDabBrushEnabled` / `setAquarelleDabBrushEnabled` a plain independent compare-then-write toggle (nothing clears it, it clears nothing, never persisted — persist keeps five keys).
- llr-02: AquarelleGlobalsPanel renders the Paint-tab "Dab brush" group (`data-testid="aquarelle-param-group-dabBrush"`, RuleSectionHeader 'Dab brush', GlobalSwitch `aquarelle-dab-brush-toggle` label 'Dab brush' bound to the toggle, five GlobalSliders Dabs / Spread / Size jitter / Rotation jitter / Opacity jitter bound to the shared `aquarellePhotoTips`, disabled while OFF, no photo requirement) when `activeTool !== 'lift'` and `isDabBrushResponseId(aquarelleBrushForActiveTool().brushId, activeTool)`.
- llr-03: the snapshot gate (aquarelleRecordState.ts), the live gate (AquarelleCanvasLayer.tsx) and the press seam (PhysicsPaintStudio.tsx) all key the dab branch on `aquarelleDabBrushEnabled` + (normal or auto) + `isDabBrushResponseId(brushId, tool)` (not Lift); the spray branches are byte-identical; `engine.setPhotoSprayArmed(sprayEnabledForSelection)` unchanged; `packages/efx-watercolor/src` untouched.
- llr-04: every fifth-mode UI surface reverted — 4 accordions (no Paintbrush import/glyph), 4 sub-tabs (no DabBrushPanel / autoColorDabDisabled), right-panel glyph chain without Paintbrush, FG swatch without 'dab' colorSource/glyph/title, shortcuts help R = 'Cycle colour mode: normal → Auto color → Photo reveal → Photo spray'; mixed case only.
- llr-05: the 9 app test files updated to the toggle model + the new AquarelleGlobalsPanel describe; all targeted vitest runs green.
- llr-06: the four skill docs updated; `261230-llr-SUMMARY.md` with llr-01..llr-06 evidence and the acceptance rows 1–12 verbatim PENDING; all gates green; the photo-tips probe clean and baselines unchanged.
- No new dependency, no persisted key, no payload/codec/Roto/AQTL change, no CSS rule change, no dev server, no watch mode, no edit in `packages/efx-watercolor/src`.
</success_criteria>

<assumption_delta_decision>
no change — the dab toggle is session-only (no persisted preference; `persistAquarelleAutoColor` keeps its five keys); record option (a) stays as jsj shipped it (zero codec / Roto schema / AQTL change); no new dependency; `packages/efx-watercolor/src` untouched.
</assumption_delta_decision>

<output>
Create `.planning/quick/261230-llr-fix-dab-brush-after-live-uat-make-dab-br/261230-llr-SUMMARY.md` when done
</output>
